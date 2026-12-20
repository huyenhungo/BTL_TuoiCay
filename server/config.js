// Mọi cấu hình đọc từ biến môi trường (file .env khi chạy ở máy, mục Environment variables khi deploy).
export function loadConfig(env) {
  const flag = (value, fallback) => (value === undefined || value === '' ? fallback : value === 'true')
  return {
    port: Number(env.PORT ?? 8080),
    host: env.HOST ?? '127.0.0.1',
    databaseUrl: env.DATABASE_URL ?? '',
    databaseSsl: flag(env.DATABASE_SSL, true),
    topicRoot: env.MQTT_TOPIC_ROOT ?? 'btl',
    seedDevice: { id: env.DEVICE_ID ?? 'tuoicay03', name: env.DEVICE_NAME ?? 'Vườn nhóm 3' },
    mqtt: {
      url: env.MQTT_URL ?? '',
      user: env.MQTT_USER ?? '',
      password: env.MQTT_PASSWORD ?? '',
      caFile: env.MQTT_CA_FILE || undefined,
    },
    secureCookie: flag(env.COOKIE_SECURE, false),
    trustProxy: flag(env.TRUST_PROXY, false),
  }
}

export function checkConfigOrExit(config) {
  const problems = []
  if (!config.databaseUrl) problems.push('Thiếu DATABASE_URL (chuỗi kết nối Supabase).')
  if (!/^mqtts?:\/\//.test(config.mqtt.url)) problems.push('MQTT_URL phải bắt đầu bằng mqtts:// (hoặc mqtt:// khi thử ở máy).')
  if (!config.mqtt.user || !config.mqtt.password) problems.push('Thiếu MQTT_USER hoặc MQTT_PASSWORD.')
  if (!/^[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*$/.test(config.topicRoot)) problems.push('MQTT_TOPIC_ROOT chỉ gồm chữ, số, gạch ngang, gạch dưới.')
  if (!/^[a-z0-9-]{1,20}$/.test(config.seedDevice.id)) problems.push('DEVICE_ID gồm chữ thường, số, gạch ngang, tối đa 20 ký tự.')
  if (problems.length) {
    console.error('Cấu hình chưa đúng:\n- ' + problems.join('\n- '))
    process.exit(1)
  }
}
