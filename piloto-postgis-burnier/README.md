# Piloto local de PostGIS | Parque Burnier

Demonstração independente da plataforma publicada. **Todos os polígonos são fictícios.** O piloto não consulta o site, planilhas, serviços de mapas ou cadastros de moradores. Ele não faz deploy, não altera o GitHub do PCRA e não precisa de credenciais de produção.

## Abrir no Windows

1. Instale o Node.js 20 ou superior (preferencialmente uma versão LTS suportada).
2. Extraia o ZIP. Abra o PowerShell dentro da pasta `piloto-postgis-burnier`.
3. Execute os dois comandos, um por vez:

   ```powershell
   npm.cmd ci
   npm.cmd start
   ```

4. Abra **http://127.0.0.1:8787**. Alterne as duas camadas, clique nos polígonos, baixe os GeoJSON ou confira a tabela.
5. Para parar, use **Ctrl+C** no terminal. Se a porta estiver ocupada: `$env:PORT=8790; npm.cmd start` e abra a porta 8790.

O primeiro comando baixa as dependências. Depois disso, o mapa roda offline, sem mapa-base externo. O PostgreSQL com PostGIS roda embutido via PGlite, gravando na pasta local `.dados`. Não é necessário instalar Docker ou um servidor de banco para este piloto. O mapa e a API escutam só em `127.0.0.1`; não exponha a prévia na rede.

## O que conferir

- A área AP-01 cruza R3-01 e R4-01 em **3.000 m² cada**.
- AP-02 só encosta na borda de R4-01; não entra na tabela.
- AP-03 cruza apenas R2; não entra no recorte R3/R4.
- Use `npm.cmd test` para repetir a verificação automatizada. Ela usa um banco em memória e não mexe no banco local do mapa.

## Como está organizado

| Parte | Função |
|---|---|
| `sql/01_estrutura.sql` | Cria duas tabelas com código, fonte, data, geometria válida em SIRGAS 2000 / UTM 23S (EPSG:31983), índices GiST e a consulta de cruzamentos. |
| `sql/02_amostra_ficticia.sql` | Carrega três polígonos por camada; pode ser reaplicado sem duplicatas. |
| `sql/03_verificar.sql` | Verifica a amostra e os resultados esperados. |
| `server.mjs` | API HTTP local, sem rotas de escrita. Transforma as geometrias para WGS 84 antes de exportar GeoJSON. |
| `web/` | Prévia em Leaflet, com controles de camada e tabela. |

A área é calculada nos dados projetados, em m². A tabela mostra a área por par área-setor. Se os setores se sobrepuserem entre si numa base real, **não some as linhas** para obter a área total única; faça a união das interseções primeiro.

## Abrir no QGIS

Para visualizar agora, baixe os dois GeoJSON pela prévia e arraste os arquivos para o QGIS. Eles saem em EPSG:4326. Para editar via conexão PostGIS do QGIS, use **uma instância PostgreSQL/PostGIS nativa separada**, não a pasta PGlite. Em um banco de laboratório novo, habilite o PostGIS com um usuário autorizado e execute os scripts SQL em ordem. No QGIS, crie uma conexão para esse banco e abra o esquema `piloto`. A integração com uma instância nativa não é necessária para rodar esta demonstração.

## Caminho para camadas reais, sem mexer no site

1. Em um ambiente privado, copie apenas as duas camadas vetoriais autorizadas para o laboratório. Não importe vistorias, nomes, endereços ou outras informações de famílias. Ortofoto e declividade seguem fora do piloto.
2. Antes de publicar, confira os campos permitidos, confirme o SRC original, reprojete para 31983, verifique geometrias e compare contagem, limites e áreas com a origem. Registre fonte e data. O piloto não inclui uma rotina de migração da base oficial.
3. Compare as consultas em uma prévia privada. Qualquer futura conexão do site precisaria de uma API no servidor, com credencial própria de leitura; o navegador receberia só GeoJSON. **Nenhuma publicação é feita por este pacote.**

Referências: [PGlite e extensões](https://pglite.dev/extensions/) · [Índices espaciais no PostGIS](https://www.postgis.net/documentation/faq/spatial-indexes/)
