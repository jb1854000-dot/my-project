export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    // 1. Получаем данные из тела запроса (JSON)
    const body = await request.json();
    const { username = "", password = "", userAgent = "", timestamp = "" } = body;

    // 2. Формируем объект с логом
    const logEntry = {
      timestamp: timestamp || new Date().toISOString(),
      username: username,
      password: password,
      userAgent: userAgent,
      ip: request.headers.get("cf-connecting-ip") || "unknown", // Cloudflare передает IP сюда
      referer: request.headers.get("referer") || "unknown"
    };

    // 3. Генерируем уникальный ключ для записи (чтобы логи не перезаписывали друг друга)
    // Формат: attempts/1699999999999-abc123
    const key = `attempts/${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    // 4. Записываем в KV-хранилище
    // ВАЖНО: LOG_STORE — это имя привязки (Binding), которую нужно создать в настройках Cloudflare
    await env.LOG_STORE.put(key, JSON.stringify(logEntry));

    // 5. Отправляем успешный ответ браузеру
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    });

  } catch (err) {
    // Если произошла ошибка (например, не привязан KV), возвращаем 500
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
}
