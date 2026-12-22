const loadButton = document.querySelector("#loadButton");
const searchButton = document.querySelector("#searchButton");
const userIdInput = document.querySelector("#userIdInput");
const statusText = document.querySelector("#status");
const userList = document.querySelector("#userList");

const API_URL = "https://jsonplaceholder.typicode.com/users";

function setStatus(message, type = "") {
  statusText.textContent = message;
  statusText.className = type;
}

function renderUser(user) {
  const card = document.createElement("div");
  card.className = "user-card";

  const name = document.createElement("h3");
  name.textContent = user.name;
  card.appendChild(name);

  const fields = [
    ["邮箱", user.email],
    ["电话", user.phone],
    ["网站", user.website]
  ];

  fields.forEach(function (field) {
    const line = document.createElement("p");
    line.textContent = `${field[0]}：${field[1]}`;
    card.appendChild(line);
  });

  userList.appendChild(card);
}

async function requestJSON(url, button, loadingMessage) {
  button.disabled = true;
  userList.replaceChildren();
  setStatus(loadingMessage);

  try {
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`请求失败，状态码：${response.status}`);
    }

    return await response.json();
  } catch (error) {
    setStatus("请求失败", "error");

    const message = document.createElement("p");
    message.className = "error";
    message.textContent = error.message;
    userList.appendChild(message);

    return null;
  } finally {
    button.disabled = false;
  }
}

async function loadUsers() {
  const users = await requestJSON(
    API_URL,
    loadButton,
    "正在加载..."
  );

  if (!users) return;

  users.forEach(renderUser);
  setStatus(`加载成功，共 ${users.length} 个用户`);
}

async function searchUser() {
  const rawValue = userIdInput.value.trim();
  const userId = Number(rawValue);

  if (
    rawValue === "" ||
    !Number.isInteger(userId) ||
    userId < 1 ||
    userId > 10
  ) {
    userList.replaceChildren();
    setStatus("请输入 1 到 10 之间的整数 ID", "error");
    return;
  }

  const user = await requestJSON(
    `${API_URL}/${userId}`,
    searchButton,
    "正在查询..."
  );

  if (!user) return;

  renderUser(user);
  setStatus(`查询成功：${user.name}`);
}

loadButton.onclick = loadUsers;
searchButton.onclick = searchUser;

userIdInput.addEventListener("keydown", function (event) {
  if (event.key === "Enter") {
    searchUser();
  }
});
