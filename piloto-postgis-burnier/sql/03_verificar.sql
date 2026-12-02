DO $teste$
BEGIN
  IF (SELECT count(*) FROM piloto.setores_risco) <> 3 OR
     (SELECT count(*) FROM piloto.areas_prioritarias) <> 3 THEN
    RAISE EXCEPTION 'Amostra incompleta';
  END IF;
  IF (SELECT count(*) FROM piloto.cruzamentos) <> 2 OR
     (SELECT count(*) FROM piloto.cruzamentos
       WHERE area_codigo = 'AP-01' AND setor_codigo IN ('R3-01','R4-01') AND area_m2 = 3000) <> 2 THEN
    RAISE EXCEPTION 'Cruzamento inesperado: são esperados dois pares de 3000 m²';
  END IF;
END $teste$;
