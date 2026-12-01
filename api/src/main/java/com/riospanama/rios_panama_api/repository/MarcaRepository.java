package com.riospanama.rios_panama_api.repository;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.riospanama.rios_panama_api.model.Marca;

public interface MarcaRepository extends JpaRepository<Marca, Long> {

    List<Marca> findByNombreIn(Collection<String> nombres);
}
