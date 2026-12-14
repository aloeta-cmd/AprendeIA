# Notificaciones push reales (propuesta, sin implementar)

Hoy la app se publica en GitHub Pages, que es **estático**: no hay servidor que pueda enviar avisos. Lo que sí funciona ahora (v1.1.0):

| Mecanismo                                                 | Cuándo avisa                                                                                    | Dónde                                              |
| --------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| Temporizador en la página (`src/lib/notify.js`)           | Con la app abierta o en segundo plano                                                           | Todos los navegadores con Notification API         |
| Periodic Background Sync (`sw.js`, evento `periodicsync`) | Con la app cerrada, cuando el navegador decide despertarla (como mucho unas pocas veces al día) | Chrome y Edge en Android, **con la app instalada** |
| Evento de calendario (`.ics` o Google Calendar)           | Siempre, lo gestiona el calendario                                                              | Todos                                              |
| Aviso «racha en peligro»                                  | Al abrir la app                                                                                 | Todos                                              |

Para avisar **siempre a la hora exacta**, también en iPhone (iOS 16.4+ con la app añadida a la pantalla de inicio), hace falta **Web Push**, y para eso, un pequeño servidor.

## Cómo sería

1. **Claves VAPID.** Se genera un par de claves una sola vez (`npx web-push generate-vapid-keys`). La pública va en la app; la privada es un **secreto** del servidor (nunca en el repositorio).
2. **Suscripción en la app.** Con permiso de notificaciones, `registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey })` devuelve una suscripción (una URL del servicio push del navegador más unas claves). La app la envía al servidor junto con la hora del recordatorio y la zona horaria.
3. **Servidor gratuito.** Un _worker_ sin estado con almacenamiento pequeño basta. Por ejemplo, **Cloudflare Workers** (plan gratuito) con **KV** o **D1** para guardar `{ suscripción, hora, zona, últimoDíaPracticado }`, y un **Cron Trigger** cada 15 minutos que:
   - busca quién tiene el recordatorio en ese tramo de su hora local y no ha practicado hoy;
   - envía el push firmado con VAPID (con una librería compatible con Workers).
     Alternativas parecidas: Deno Deploy o Vercel, con su cron.
4. **La app avisa de la práctica.** Al terminar una lección, la app hace un `POST` con el día practicado, para no avisar en vano. Sin cuentas: la suscripción hace de identificador anónimo.
5. **Service worker.** Un manejador `push` muestra la notificación (`self.registration.showNotification`). El `notificationclick` ya existe.

## Costos y riesgos

- **Gratis** para el volumen previsto (decenas o cientos de usuarios), dentro de los límites del plan gratuito.
- Exige **guardar datos en un servidor** (la suscripción y la hora): habría que actualizar la nota de privacidad, ofrecer cancelar el recordatorio (borra la suscripción) y caducar suscripciones inválidas (respuesta 404 o 410 del servicio push).
- Un **secreto** (la clave VAPID privada) que gestionar en el proveedor, fuera del repositorio.
- Un componente más que mantener y vigilar.

## Recomendación

Empezar con lo actual (temporizador, sincronización periódica y calendario) y medir si hace falta más. Si el uso diario en el celular lo pide, el worker es un trabajo de uno o dos días.
