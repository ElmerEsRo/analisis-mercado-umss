# Análisis de mercado · Ingeniería de Sistemas, UMSS

Grupo 22 · Taller de Simulación de Sistemas

## Ejecución local en Windows

Descomprimir el ZIP. Abrir PowerShell en la carpeta que contiene package.json. Instalar Node.js 24.x y ejecutar lo siguiente.

```powershell
npm ci
npm run demo
```

Abrir http://127.0.0.1:3000. El modo de demostración usa el usuario **admin** y la clave **admin**. Solo escucha conexiones locales y guarda los datos en .local/demo. Para detenerlo, usar Ctrl+C. La primera carga puede tardar mientras se compila la aplicación.

Para usar otra contraseña, copiar .env.example a .env.local, configurar ADMIN_PASSWORD con una clave única de al menos 16 caracteres y ejecutar npm run dev. DATABASE_URL es opcional en un único proceso local. No compartir la carpeta .local ni los archivos de entorno.

## Carga

1. Abrir Datos. Cargar por separado los Excel originales de titulados y empleadores. El límite por libro es de 3,5 MB y 1500 respuestas en la primera hoja. Para un lote nuevo, descargar la plantilla correspondiente y respetar el orden de las columnas.
2. Comprobar la referencia del archivo y los avisos. El periodo de respuesta corresponde a los libros originales identificados por SHA-256. La fecha de carga registra otra operación.
3. Elegir Excel para reproducir el informe. Formularios muestra únicamente las respuestas breves. Combinado reúne ambas fuentes y puede duplicar a una persona registrada por dos vías. No registrar otra vez a participantes del Excel.
4. Conservar cada Excel original por separado. Reemplazar un lote conserva los formularios y el lote de la otra encuesta. Si se actualiza desde una versión anterior, volver a cargar ambos originales una vez para disponer de los nuevos campos. Si ya están actualizados, se rechazará el duplicado.

## Actualizar el repositorio conectado a Vercel

Guardar los cambios en una rama y conservar una copia de los datos anteriores. Copiar el contenido del ZIP en la raíz de la aplicación, sin crear otra carpeta intermedia. No reemplazar .git ni las configuraciones privadas. Eliminar del repositorio los archivos obsoletos de la aplicación anterior que entren en conflicto. Revisar git status y el contenido del commit antes de publicarlo. No incluir respuestas, exportaciones, .env.local ni claves.

Configurar el proyecto con Next.js y Node.js 24.x. Usar npm ci para instalar y npm run build para compilar. Mantener como raíz la carpeta que contiene package.json y la salida predeterminada de Next.js.

| Variable de Vercel | Valor |
| --- | --- |
| ADMIN_PASSWORD | Contraseña del usuario admin. Para una demostración aislada admite admin. Para datos reales, usar una clave privada de al menos 16 caracteres. |
| DATABASE_URL | Cadena de conexión PostgreSQL con SSL, preferentemente agrupada. Usar una base dedicada. |

Las dos variables son del servidor. Evitar el prefijo NEXT_PUBLIC_. La aplicación crea la tabla tss22 al primer acceso y necesita permiso para crearla. Las escrituras bloquean el registro JSONB dentro de una transacción. No se transfieren los datos locales a Vercel automáticamente.

Probar primero con una base independiente en Preview. Revisar las variables de Production y desplegar la rama de producción. Después de cambiar una variable se requiere un nuevo despliegue. Ingresar, cargar los archivos, cerrar sesión y verificar que los resultados persistan al volver a entrar. Un acceso público con clave admin permitiría consultar, descargar y reemplazar los datos.

## Funciones

| Historia | Módulos | Verificación |
| --- | --- | --- |
| HU-01 | Encuestas y Titulados | El año de egreso se registra por formulario. La experiencia del Excel no sustituye a la antigüedad desde el egreso. |
| HU-02 | Cruces y Reportes | Área e institución preferida. Se distingue el nivel cursado del futuro. |
| HU-03 | Cruces | Nivel cursado y financiación previa. Las intenciones de financiación se analizan por separado. |
| HU-04 | Competencias | Respuestas empresariales por categoría. En los formularios se compara formación adquirida y exigencia en escala de 1 a 5. |
| HU-05 | Reportes | CSV y XLSX de cada base. Excel ampliado con las dos encuestas, corte, exclusiones, validación y diccionario. |

Los botones del encabezado exportan las tablas del módulo abierto. Los gráficos compatibles se pueden descargar en SVG. El detalle es de uso interno y omite nombres empresariales, teléfonos, correos y claves de acceso. Las exportaciones no sustituyen los archivos originales de carga. El padrón utiliza coincidencias de nombre y no registra gestiones de contacto.

## Pruebas

```powershell
npm test
npm run build
npm run test:integracion
```

Para los controles de las cifras del estudio, definir antes de npm test la variable CARPETA_ENCUESTAS con la ruta de los dos libros originales, fuera del proyecto. Sin esa variable se omiten las pruebas que dependen de los libros. La prueba de integración utiliza almacenamiento temporal independiente.

![Análisis de satisfacción y concordancia](docs/ajuste.png)
![Seguimiento académico](docs/reporte.png)
