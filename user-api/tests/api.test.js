// 使用node22自带的node:test模块进行测试
//  每一次改动代码后，运行测试文件，确保代码的正确性
// 部署上线前，跑一遍；基本的工程习惯

const { test } = require("node:test");
const assert = require("node:assert/strict");

const BASE_URL = process.env.TEST_API_URL || "http://localhost:3000/api";
const TEST_EMAIL = `auto_test.${Date.now()}@example.com`;
const TEST_PASSWORD = "Test1234!";

let token;
let createdUserId;

async function request(path, options = {}) {
  const headers = { ...options.headers };
  if (options.body) headers["Content-Type"] = "application/json";
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  });
  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }
  return { status: response.status, data };
}

test("1.未登录访问用户列表返回401", async () => {
  const response = await fetch(`${BASE_URL}/users`);
  assert.equal(response.status, 401);
});
test("2.注册新用户返回201且不泄露密码哈希", async () => {
  const response = await request("/auth/register", {
    method: "POST",
    body: JSON.stringify({
      name: "自动测试用户",
      email: TEST_EMAIL,
      password: TEST_PASSWORD,
    }),
  });
  assert.equal(response.status, 201);
  assert.equal(response.data.email, TEST_EMAIL);
  assert.equal(response.data.password_hash, undefined);
  createdUserId = response.data.id;
});

test("3.重复邮箱注册返回409", async () => {
  const response = await request("/auth/register", {
    method: "POST",
    body: JSON.stringify({
      name: "重复用户",
      email: TEST_EMAIL,
      password: TEST_PASSWORD,
    }),
  });
  assert.equal(response.status, 409);
});

test("4.弱密码注册返回400", async () => {
  const response = await request("/auth/register", {
    method: "POST",
    body: JSON.stringify({
      name: "弱密码用户",
      email: `weak_password_${Date.now()}@example.com`,
      password: "123",
    }),
  });
  assert.equal(response.status, 400);
});

test("5.错误密码登录返回401", async () => {
  const response = await request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: TEST_EMAIL, password: "WrongPassword123!" }),
  });
  assert.equal(response.status, 401);
});

test("6.正确密码登录返回200且获取token", async () => {
  const response = await request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: TEST_EMAIL, password: TEST_PASSWORD }),
  });
  assert.equal(response.status, 200);
  assert.ok(response.data.token);
  token = response.data.token;
});

test("7.携带token获取用户列表返回200", async () => {
  const response = await request("/users");
  assert.equal(response.status, 200);
  assert.ok(Array.isArray(response.data));
});
test("8.非法ID返回400", async () => {
  const response = await request("/users/invalid-id");
  assert.equal(response.status, 400);
});

test("9.不存在的用户返回404", async () => {
  const response = await request("/users/999999");
  assert.equal(response.status, 404);
});

test("10.删除测试账号返回204,重复删除返回404", async () => {
  const first = await request(`/users/${createdUserId}`, { method: "DELETE" });
  assert.equal(first.status, 204);
  const second = await request(`/users/${createdUserId}`, { method: "DELETE" });
  assert.equal(second.status, 404);
});

test("11.测试AI聊天接口", async () => {
  const response = await request("/ai/chat", {
    method: "POST",
    body: JSON.stringify({ message: "你好，AI助手！" }),
  });
  assert.equal(response.status, 200);
  assert.ok(response.data.reply);
});
