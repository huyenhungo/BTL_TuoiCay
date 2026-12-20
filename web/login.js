const form = document.getElementById('loginForm')
const message = document.getElementById('message')
const submit = document.getElementById('submit')

form.addEventListener('submit', async event => {
  event.preventDefault()
  message.textContent = ''
  submit.disabled = true
  try {
    const response = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: form.username.value, password: form.password.value }),
    })
    const body = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(body.error ?? 'Không đăng nhập được.')
    location.assign('/')
  } catch (error) {
    message.textContent = error.message
    submit.disabled = false
  }
})
