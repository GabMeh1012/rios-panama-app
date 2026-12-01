package com.riospanama.rios_panama_api.repository;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.riospanama.rios_panama_api.model.TipoContaminacion;

public interface TipoContaminacionRepository extends JpaRepository<TipoContaminacion, Long> {

    List<TipoContaminacion> findByNombreIn(Collection<String> nombres);
}
