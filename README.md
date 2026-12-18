# Explorador de datos.gob.ar

Web app para buscar, entender y graficar los conjuntos de datos del
[Portal Nacional de Datos Abiertos](https://datos.gob.ar), usando en vivo su API pública (CKAN 2.11).

## Qué incluye

- **Inicio**: totales del catálogo, reparto por tema, organismos que más publican, formatos y datasets actualizados hace poco.
- **Explorar** (`/datasets`): búsqueda de texto con filtros por tema, organismo, formato y etiquetas. Los filtros viven en la URL, así que cualquier búsqueda se puede compartir.
- **Dataset** (`/datasets/:nombre`): descripción, frecuencia de actualización legible, licencia, etiquetas y recursos con descarga y URL de API.
- **Recurso** (`/datasets/:nombre/recursos/:id`): tabla y gráfico (líneas o barras, con separación por categoría). Usa `datastore_search` cuando el recurso está en el almacén de datos y, si es un CSV de un dominio `.gob.ar`, lo previsualiza a través del proxy.
- **Temas**, **Organismos** y **Usar la API** (con un armador de consultas y ejemplos en JavaScript, Python y curl).
- Modo claro y oscuro, diseño adaptable a móvil.

## Cómo correrlo

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # chequeo de tipos + build de producción
npm run preview  # sirve el build con los mismos proxies
```

## Cómo se conecta con el portal

La API de datos.gob.ar no envía cabeceras CORS y, además, no responde a pedidos que salen de centros de datos (Vercel, AWS y similares), así que un proxy en el servidor no sirve en producción.

- **API (CKAN):** se consulta por JSONP, que CKAN acepta con el parámetro `callback`. El navegador de cada visitante pide los datos directo al portal (`src/api/ckan.ts`).
- **Vista previa de CSV:** primero se intenta descargar el archivo directo desde el navegador, lo que funciona si el sitio del organismo permite CORS. Si no, se usa `/csv-proxy?url=...`, que solo acepta hosts `.gob.ar` (también valida cada redirección), con un tope de 5 MB y 20 segundos. En desarrollo el proxy corre en tu máquina y llega a todos los sitios; en Vercel solo llega a los que no bloquean servidores externos. Si nada funciona, la app ofrece descargar el archivo. La lógica está en `server/csvProxy.ts`, que usan el middleware de Vite y la función `api/csv-proxy.ts`.
- Los recursos cargados en el almacén de datos del portal (`datastore_search`) se ven como tabla y gráfico en cualquier entorno.

## Despliegue

Está preparado para Vercel: importar la carpeta como proyecto (framework Vite). En otro hosting hay que replicar los dos proxies y el fallback de rutas a `index.html`.

## Stack

Vite, React 19, TypeScript, Tailwind CSS 4, TanStack Query, React Router, Recharts y PapaParse. Tipografía Archivo, de la fundidora argentina Omnibus-Type.

Proyecto independiente, no oficial. Creado por [Carlos Spagnolo](https://carlos-spagnolo.vercel.app/).
