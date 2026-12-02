CREATE EXTENSION IF NOT EXISTS postgis;
CREATE SCHEMA IF NOT EXISTS piloto;

CREATE TABLE IF NOT EXISTS piloto.setores_risco (
  codigo text PRIMARY KEY,
  nome text NOT NULL,
  grau text NOT NULL CHECK (grau IN ('R1','R2','R3','R4')),
  fonte text NOT NULL,
  data_referencia date NOT NULL,
  geom geometry(MultiPolygon,31983) NOT NULL
    CHECK (NOT ST_IsEmpty(geom) AND ST_IsValid(geom))
);
CREATE TABLE IF NOT EXISTS piloto.areas_prioritarias (
  codigo text PRIMARY KEY,
  nome text NOT NULL,
  fonte text NOT NULL,
  data_referencia date NOT NULL,
  geom geometry(MultiPolygon,31983) NOT NULL
    CHECK (NOT ST_IsEmpty(geom) AND ST_IsValid(geom))
);
CREATE INDEX IF NOT EXISTS setores_geom_gix ON piloto.setores_risco USING gist (geom);
CREATE INDEX IF NOT EXISTS areas_geom_gix ON piloto.areas_prioritarias USING gist (geom);
CREATE OR REPLACE VIEW piloto.cruzamentos AS
WITH pares AS (
  SELECT a.codigo AS area_codigo, r.codigo AS setor_codigo, r.grau,
         ST_Area(ST_Intersection(a.geom, r.geom)) AS area_m2
  FROM piloto.areas_prioritarias a
  JOIN piloto.setores_risco r ON ST_Intersects(a.geom, r.geom)
  WHERE r.grau IN ('R3','R4')
)
SELECT area_codigo, setor_codigo, grau, round(area_m2::numeric,2) AS area_m2
FROM pares WHERE area_m2 > 0;
