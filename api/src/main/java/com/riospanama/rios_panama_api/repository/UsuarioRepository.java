package com.riospanama.rios_panama_api.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.riospanama.rios_panama_api.model.Usuario;

public interface UsuarioRepository extends JpaRepository<Usuario, Long> {

    Optional<Usuario> findByCorreoIgnoreCase(String correo);
}
