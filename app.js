const message = document.getElementById("message");
const password = document.getElementById("password");
const result = document.getElementById("result");
const status = document.getElementById("status");

const encryptBtn = document.getElementById("encryptBtn");
const decryptBtn = document.getElementById("decryptBtn");
const clearBtn = document.getElementById("clearBtn");
const copyBtn = document.getElementById("copyBtn");

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function showStatus(text) {
  status.textContent = text;
}

function toBase64(bytes) {
  let text = "";

  for (let i = 0; i < bytes.length; i++) {
    text += String.fromCharCode(bytes[i]);
  }

  return btoa(text);
}

function fromBase64(text) {
  const binary = atob(text);
  const bytes = new Uint8Array(binary.length);

  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  return bytes;
}

async function getKey(secret, salt) {
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    "PBKDF2",
    false,
    ["deriveKey"]
  );

  return await crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: salt,
      iterations: 100000,
      hash: "SHA-256"
    },
    keyMaterial,
    {
      name: "AES-GCM",
      length: 256
    },
    false,
    ["encrypt", "decrypt"]
  );
}

async function encryptText() {
  if (message.value.trim() === "" || password.value === "") {
    showStatus("Введите текст и ключ.");
    return;
  }

  try {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await getKey(password.value, salt);

    const encrypted = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv: iv },
      key,
      encoder.encode(message.value)
    );

    const data = {
      salt: toBase64(salt),
      iv: toBase64(iv),
      text: toBase64(new Uint8Array(encrypted))
    };

    result.value = btoa(JSON.stringify(data));
    showStatus("Текст зашифрован.");
  } catch (e) {
    showStatus("Ошибка при шифровании.");
  }
}

async function decryptText() {
  if (message.value.trim() === "" || password.value === "") {
    showStatus("Введите строку и ключ.");
    return;
  }

  try {
    const data = JSON.parse(atob(message.value));
    const salt = fromBase64(data.salt);
    const iv = fromBase64(data.iv);
    const encrypted = fromBase64(data.text);
    const key = await getKey(password.value, salt);

    const decrypted = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: iv },
      key,
      encrypted
    );

    result.value = decoder.decode(decrypted);
    showStatus("Текст расшифрован.");
  } catch (e) {
    showStatus("Не удалось расшифровать текст.");
  }
}

function clearText() {
  message.value = "";
  password.value = "";
  result.value = "";
  showStatus("");
}

async function copyText() {
  if (result.value === "") {
    showStatus("Нет текста для копирования.");
    return;
  }

  try {
    await navigator.clipboard.writeText(result.value);
    showStatus("Результат скопирован.");
  } catch (e) {
    showStatus("Не удалось скопировать результат.");
  }
}

encryptBtn.addEventListener("click", encryptText);
decryptBtn.addEventListener("click", decryptText);
clearBtn.addEventListener("click", clearText);
copyBtn.addEventListener("click", copyText);
