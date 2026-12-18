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

## Por qué hay un proxy

La API de datos.gob.ar no envía cabeceras CORS y los CSV están alojados en sitios de cada organismo, así que el navegador no puede leerlos directamente:

- `/ckan/*` se reenvía a `https://datos.gob.ar/api/3/action/*` (proxy de Vite en desarrollo, rewrite de `vercel.json` en producción).
- `/csv-proxy?url=...` descarga un CSV solo si el host termina en `.gob.ar` (también valida cada redirección), con un tope de 5 MB y 20 segundos. La lógica está en `server/csvProxy.ts` y la usan tanto el middleware de Vite como la función `api/csv-proxy.ts` de Vercel.

## Despliegue

Está preparado para Vercel: importar la carpeta como proyecto (framework Vite). En otro hosting hay que replicar los dos proxies y el fallback de rutas a `index.html`.

## Stack

Vite, React 19, TypeScript, Tailwind CSS 4, TanStack Query, React Router, Recharts y PapaParse. Tipografía Archivo, de la fundidora argentina Omnibus-Type.

Proyecto independiente, no oficial. Creado por [Carlos Spagnolo](https://carlos-spagnolo.vercel.app/).
