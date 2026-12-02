-- Retângulos didáticos em UTM 23S, sem vínculo com imóveis ou áreas reais.
INSERT INTO piloto.setores_risco (codigo,nome,grau,fonte,data_referencia,geom) VALUES
  ('R3-01','Setor fictício R3','R3','Amostra sintética',DATE '2026-12-02',ST_Multi(ST_MakeEnvelope(600000,7500000,600100,7500100,31983))),
  ('R4-01','Setor fictício R4','R4','Amostra sintética',DATE '2026-12-02',ST_Multi(ST_MakeEnvelope(600100,7500000,600200,7500100,31983))),
  ('R2-01','Setor fictício R2','R2','Amostra sintética',DATE '2026-12-02',ST_Multi(ST_MakeEnvelope(600050,7500200,600150,7500300,31983)))
ON CONFLICT (codigo) DO NOTHING;
INSERT INTO piloto.areas_prioritarias (codigo,nome,fonte,data_referencia,geom) VALUES
  ('AP-01','Área que cruza R3 e R4','Amostra sintética',DATE '2026-12-02',ST_Multi(ST_MakeEnvelope(600050,7500020,600150,7500080,31983))),
  ('AP-02','Área que só toca a borda de R4','Amostra sintética',DATE '2026-12-02',ST_Multi(ST_MakeEnvelope(600200,7500020,600250,7500080,31983))),
  ('AP-03','Área que cruza apenas R2','Amostra sintética',DATE '2026-12-02',ST_Multi(ST_MakeEnvelope(600070,7500220,600130,7500280,31983)))
ON CONFLICT (codigo) DO NOTHING;
