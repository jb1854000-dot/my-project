export async function onRequestGet(context) {
  const { request, env } = context;

  // 1. Получаем ключ из URL (например, ?key=my-secret-123)
  const url = new URL(request.url);
  const providedKey = url.searchParams.get("key");

  // 2. Получаем секретный ключ из переменных окружения Cloudflare
  // Если переменная не задана, по умолчанию используется "changeme"
  const expectedKey = env.LOGS_SECRET || "changeme";

  // 3. Проверка доступа
  if (providedKey !== expectedKey) {
    return new Response("Forbidden: Неверный ключ доступа", { status: 403 });
  }

  try {
    // 4. Получаем список всех ключей, которые начинаются с "attempts/"
    const list = await env.LOG_STORE.list({ prefix: "attempts/" });
    const results = [];

    // 5. Проходимся по каждому ключу и достаем его содержимое
    for (const item of list.keys) {
      const rawData = await env.LOG_STORE.get(item.name);
      try {
        // Пытаемся распарсить JSON и добавить имя ключа
        results.push({ key: item.name, ...JSON.parse(rawData) });
      } catch (e) {
        // Если данные повреждены, выводим как есть
        results.push({ key: item.name, raw: rawData });
      }
    }

    // 6. Сортируем логи: самые новые сверху (по времени timestamp)
    results.sort((a, b) => (b.timestamp > a.timestamp ? 1 : -1));

    // 7. Отдаем результат
    return new Response(JSON.stringify(results, null, 2), {
      status: 200,
      headers: { "Content-Type": "application/json; charset=utf-8" }
    });

  } catch (err) {
    // Если произошла ошибка (например, нет привязки KV)
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
}
