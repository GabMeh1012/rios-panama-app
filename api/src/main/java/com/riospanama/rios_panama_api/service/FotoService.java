package com.riospanama.rios_panama_api.service;

import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.LocalDate;
import java.util.Iterator;
import java.util.UUID;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageInputStream;
import javax.imageio.stream.ImageOutputStream;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import com.riospanama.rios_panama_api.dto.FotoResponse;

import jakarta.annotation.PostConstruct;

/**
 * Fotos de los reportes: las recibe de la app, las achica y las guarda en Supabase Storage.
 *
 * Para que ocupen poco espacio, cada foto se guarda como JPEG de máximo 1280 px por lado
 * (normalmente 100–300 KB, frente a los 3–5 MB de una foto de celular). Al volver a
 * comprimirla también se borran los datos ocultos de la imagen (por ejemplo, el GPS del
 * teléfono que la tomó).
 *
 * Configuración (variables de entorno):
 *   SUPABASE_SECRET_KEY: clave secreta de Supabase (Project Settings → API Keys).
 *                        Solo vive en el servidor; nunca va en la app.
 */
@Service
public class FotoService {

    private static final Logger log = LoggerFactory.getLogger(FotoService.class);

    public static final int LADO_MAXIMO = 1280;           // píxeles del lado más largo
    public static final long BYTES_MAXIMOS_ENTRADA = 12L * 1024 * 1024; // lo que acepta la API (antes de comprimir)
    // Dimensiones máximas que se aceptan. Se revisan ANTES de abrir la imagen completa: un
    // archivo pequeño puede declarar dimensiones enormes y agotar la memoria del servidor.
    public static final int LADO_MAXIMO_ENTRADA = 8000;
    public static final long PIXELES_MAXIMOS_ENTRADA = 16_000_000L;
    private static final long BYTES_OBJETIVO = 400L * 1024; // tamaño al que se intenta llegar
    private static final float[] CALIDADES = {0.78f, 0.68f, 0.58f, 0.48f};

    private final String supabaseUrl;
    private final String claveSecreta;
    private final String bucket;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();

    public FotoService(@Value("${app.supabase.url}") String supabaseUrl,
                       @Value("${app.supabase.secret-key:}") String claveSecreta,
                       @Value("${app.fotos.bucket:fotos-reportes}") String bucket) {
        this.supabaseUrl = supabaseUrl.replaceAll("/+$", "");
        this.claveSecreta = claveSecreta == null ? "" : claveSecreta.trim();
        this.bucket = bucket;
    }

    @PostConstruct
    void avisarSiFaltaConfiguracion() {
        if (claveSecreta.isEmpty()) {
            log.warn("SUPABASE_SECRET_KEY no está configurada: no se podrán subir fotos ni crear reportes.");
        }
    }

    /** Inicio de los enlaces públicos de las fotos de este proyecto. */
    public String prefijoPublico() {
        return supabaseUrl + "/storage/v1/object/public/" + bucket + "/reportes/";
    }

    /** true si el enlace es una foto subida por esta API (y no cualquier imagen de internet). */
    public boolean esFotoDeEsteProyecto(String url) {
        return url != null && url.startsWith(prefijoPublico()) && url.endsWith(".jpg") && !url.contains("..");
    }

    public FotoResponse subir(MultipartFile archivo) {
        if (claveSecreta.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "El servidor no tiene configurado el almacenamiento de fotos.");
        }
        if (archivo == null || archivo.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Agrega una foto del río.");
        }
        if (archivo.getSize() > BYTES_MAXIMOS_ENTRADA) {
            throw new ResponseStatusException(HttpStatus.CONTENT_TOO_LARGE, "La foto es demasiado grande.");
        }

        BufferedImage original = leerImagen(archivo);
        BufferedImage reducida = reducir(original);
        byte[] jpeg = comprimir(reducida);

        LocalDate hoy = LocalDate.now();
        String ruta = String.format("reportes/%d/%02d/%s.jpg", hoy.getYear(), hoy.getMonthValue(), UUID.randomUUID());
        guardarEnSupabase(ruta, jpeg);

        String url = supabaseUrl + "/storage/v1/object/public/" + bucket + "/" + ruta;
        return new FotoResponse(url, jpeg.length, reducida.getWidth(), reducida.getHeight());
    }

    static BufferedImage leerImagen(MultipartFile archivo) {
        try (InputStream entrada = archivo.getInputStream();
             ImageInputStream flujo = ImageIO.createImageInputStream(entrada)) {
            Iterator<ImageReader> lectores = ImageIO.getImageReaders(flujo);
            if (!lectores.hasNext()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "El archivo no es una foto válida. Usa una imagen JPG o PNG.");
            }
            ImageReader lector = lectores.next();
            try {
                lector.setInput(flujo, true, true);
                int ancho = lector.getWidth(0);   // solo lee el encabezado
                int alto = lector.getHeight(0);
                if (ancho > LADO_MAXIMO_ENTRADA || alto > LADO_MAXIMO_ENTRADA
                        || (long) ancho * alto > PIXELES_MAXIMOS_ENTRADA) {
                    throw new ResponseStatusException(HttpStatus.CONTENT_TOO_LARGE,
                            "Las dimensiones de la foto son demasiado grandes. Prueba con otra foto.");
                }
                return lector.read(0);
            } finally {
                lector.dispose();
            }
        } catch (ResponseStatusException e) {
            throw e;
        } catch (IOException | RuntimeException e) {
            // Una imagen dañada puede fallar de varias formas al leerla.
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No se pudo leer la foto.");
        }
    }

    // Achica la foto para que su lado más largo mida como máximo 1280 px, y la pasa a
    // colores RGB sobre fondo blanco (las PNG con transparencia quedarían negras en JPEG).
    private static BufferedImage reducir(BufferedImage original) {
        int ancho = original.getWidth();
        int alto = original.getHeight();
        double escala = Math.min(1.0, (double) LADO_MAXIMO / Math.max(ancho, alto));
        int nuevoAncho = Math.max(1, (int) Math.round(ancho * escala));
        int nuevoAlto = Math.max(1, (int) Math.round(alto * escala));

        BufferedImage destino = new BufferedImage(nuevoAncho, nuevoAlto, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = destino.createGraphics();
        try {
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
            g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
            g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            g.setColor(Color.WHITE);
            g.fillRect(0, 0, nuevoAncho, nuevoAlto);
            g.drawImage(original, 0, 0, nuevoAncho, nuevoAlto, null);
        } finally {
            g.dispose();
        }
        return destino;
    }

    // Guarda como JPEG bajando la calidad hasta quedar cerca de 400 KB.
    private static byte[] comprimir(BufferedImage imagen) {
        byte[] resultado = null;
        for (float calidad : CALIDADES) {
            resultado = aJpeg(imagen, calidad);
            if (resultado.length <= BYTES_OBJETIVO) break;
        }
        return resultado;
    }

    private static byte[] aJpeg(BufferedImage imagen, float calidad) {
        Iterator<ImageWriter> escritores = ImageIO.getImageWritersByFormatName("jpeg");
        if (!escritores.hasNext()) {
            throw new IllegalStateException("No hay codificador JPEG disponible");
        }
        ImageWriter escritor = escritores.next();
        ByteArrayOutputStream salida = new ByteArrayOutputStream();
        try (ImageOutputStream flujo = ImageIO.createImageOutputStream(salida)) {
            escritor.setOutput(flujo);
            ImageWriteParam parametros = escritor.getDefaultWriteParam();
            parametros.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
            parametros.setCompressionQuality(calidad);
            escritor.write(null, new IIOImage(imagen, null, null), parametros);
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "No se pudo procesar la foto.");
        } finally {
            escritor.dispose();
        }
        return salida.toByteArray();
    }

    // Sube el archivo a Supabase Storage. Con las claves nuevas (sb_secret_...) solo va en
    // la cabecera "apikey"; con la clave antigua service_role (un JWT) va en las dos.
    private void guardarEnSupabase(String ruta, byte[] jpeg) {
        HttpRequest.Builder pedido = HttpRequest.newBuilder()
                .uri(URI.create(supabaseUrl + "/storage/v1/object/" + bucket + "/" + ruta))
                .timeout(Duration.ofSeconds(30))
                .header("apikey", claveSecreta)
                .header("Content-Type", "image/jpeg")
                .header("Cache-Control", "max-age=31536000")
                .header("x-upsert", "false")
                .POST(HttpRequest.BodyPublishers.ofByteArray(jpeg));
        if (!claveSecreta.startsWith("sb_")) {
            pedido.header("Authorization", "Bearer " + claveSecreta);
        }
        try {
            HttpResponse<String> respuesta = http.send(pedido.build(), HttpResponse.BodyHandlers.ofString());
            if (respuesta.statusCode() / 100 != 2) {
                log.error("Supabase Storage respondió {} al subir {}: {}", respuesta.statusCode(), ruta, respuesta.body());
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                        "No se pudo guardar la foto en el servidor. Inténtalo de nuevo.");
            }
        } catch (IOException e) {
            log.error("Error de conexión con Supabase Storage", e);
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "No se pudo guardar la foto en el servidor. Inténtalo de nuevo.");
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Se interrumpió la subida de la foto.");
        }
    }
}
