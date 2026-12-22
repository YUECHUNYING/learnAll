const loadButton = document.querySelector("#loadButton");
const statusText = document.querySelector("#status");
const userList = document.querySelector("#userList");

async function loadUsers() {
  loadButton.disabled = true;
  statusText.textContent = "正在加载...";
  userList.innerHTML = "";

  try {
    const response = await fetch(
      "https://jsonplaceholder.typicode.com/users"
    );

    if (!response.ok) {
      throw new Error(`请求失败，状态码：${response.status}`);
    }

    const users = await response.json();

    statusText.textContent = `加载成功，共 ${users.length} 个用户`;

    users.forEach(function (user) {
      const card = document.createElement("div");
      card.className = "user-card";

      const name = document.createElement("h3");
      name.textContent = user.name;

      const email = document.createElement("p");
      email.textContent = `邮箱：${user.email}`;

      const company = document.createElement("p");
      company.textContent = `公司：${user.company.name}`;

      card.appendChild(name);
      card.appendChild(email);
      card.appendChild(company);

      userList.appendChild(card);
    });
  } catch (error) {
    statusText.textContent = "加载失败";
    statusText.className = "error";

    const message = document.createElement("p");
    message.className = "error";
    message.textContent = error.message;

    userList.appendChild(message);
  } finally {
    loadButton.disabled = false;
  }
}

loadButton.onclick = loadUsers;
