const express = require("express");
const cors = require("cors");
const app = express();
require("dotenv").config();

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error("请在.env中配置JWT——SECRET");
}

const prisma = require("./db");

const LLM_API_URL = process.env.LLM_API_URL;
const LLM_API_KEY = process.env.LLM_API_KEY;
const LLM_MODEL = process.env.LLM_MODEL;

function cleanText(value, maxLength) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

const PORT = Number(process.env.PORT) || 3000;
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
  }),
);
// const PORT = 3000;
// app.use(
//   cors({
//     origin: "http://localhost:5173", // 允许来自 React 应用的请求
//   }),
// ); // 允许跨域请求

// post新增用户需要提交JSON， express默认不会自动更新，所以要在所有路由之前添加
// 先解析请求体，后面的路由才能读到req.body
app.use(express.json());

app.use((error, req, res, next) => {
  if (error instanceof SyntaxError && "body" in error) {
    return res.status(400).json({
      message: "请求体必须是合法的JSON",
    });
  }
  next(error);
});

// 注册接口
app.post("/api/auth/register", async (req, res) => {
  const { name, email, password, phone, website, company } = req.body || {};
  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string"
  ) {
    return res.status(400).json({
      message: "姓名、邮箱及密码必须是文本",
    });
  }

  const trimedName = cleanText(name, 50);
  const trimedEmail = cleanText(email, 120).toLocaleLowerCase();
  if (!trimedName || !trimedEmail) {
    return res.status(400).json({
      message: "姓名和邮箱不能为空",
    });
  }

  if (!isValidEmail(trimedEmail)) {
    return res.status(400).json({
      message: "邮箱格式不正确",
    });
  }

  if (password.length < 8 || password.length > 72) {
    return res.status(400).json({
      message: "密码长度必须在8-72位之间",
    });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  try {
    const user = await prisma.users.create({
      data: {
        name: trimedName,
        email: trimedEmail,
        password_hash: passwordHash,
        phone: cleanText(phone, 30),
        website: cleanText(website, 120),
        company_name: cleanText(company?.name, 100) || "未填写公司",
      },
    });
    return res.status(201).json({
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      website: user.website,
      company: {
        name: user.company_name,
      },
      created_at: user.created_at,
    });
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({
        message: "邮箱已存在",
      });
    }
    console.log("注册失败", error);
    return res.status(500).json({
      message: "注册失败，请稍后重试",
    });
  }
});

// 登录接口
app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== "string" || typeof password !== "string") {
    return res.status(400).json({
      message: "邮箱和密码必须是文本",
    });
  }
  const normalizedEmail = cleanText(email, 120).toLowerCase();
  try {
    const user = await prisma.users.findUnique({
      where: {
        email: normalizedEmail,
      },
    });
    if (!user || !user.password_hash) {
      return res.status(401).json({
        message: "邮箱或密码错误",
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      return res.status(401).json({
        message: "邮箱或密码错误",
      });
    }
    const token = jwt.sign({ userId: user.id }, JWT_SECRET, {
      expiresIn: "7d",
    });
    return res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        website: user.website,
        company: {
          name: user.company_name,
        },
        created_at: user.created_at,
      },
    });
  } catch (error) {
    console.log("登录失败", error);
    return res.status(500).json({
      message: "登录失败，请稍后重试",
    });
  }
});

function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "请先登录",
    });
  }
  const token = authHeader.slice(7).trim();
  if (!token) {
    return res.status(401).json({
      message: "Token不能为空",
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (!decoded.userId) {
      return res.status(401).json({
        message: "token无效",
      });
    }
    req.user = {
      id: decoded.userId,
    };
    return next();
  } catch (error) {
    const message =
      error.name === "TokenExpiredError"
        ? "登录已过期,请重新登录"
        : "Token无效，请重新登录";
    return res.status(401).json({
      message,
    });
  }
}

// 获取用户数据列表
// app.get("/api/users", (req, res) => {
//   res.json(users);
// });

// 获取用户数据 改为数据库查询
app.get("/api/users", authenticateToken, async (req, res) => {
  try {
    const users = await prisma.users.findMany({
      orderBy: {
        id: "asc",
      },
    });

    const result = users.map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      website: user.website,
      company: {
        name: user.company_name,
      },
      created_at: user.created_at,
    }));
    res.json(result);
  } catch (error) {
    res.status(500).json({
      message: "服务器暂时无法获取用户列表",
    });
  }
});

// 获取用户详情
// app.get("/api/users/:id", (req, res) => {
//   const id = Number(req.params.id);
//   if (!Number.isInteger(id) || id < 1) {
//     return res.status(400).json({
//       message: "用户ID必须是正整数",
//     });
//   }

//   const user = users.find((u) => u.id === id);
//   if (!user) {
//     return res.status(404).json({
//       message: "用户不存在",
//     });
//   }
//   res.json(user);
// });

// 获取用户详情改为拉取数据库查询
app.get("/api/users/:id", authenticateToken, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({
      message: "用户ID必须是正整数",
    });
  }
  try {
    const user = await prisma.users.findUnique({
      where: {
        id: id,
      },
    });

    if (!user) {
      return res.status(404).json({
        message: "用户不存在",
      });
    }

    res.json({
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      website: user.website,
      company: {
        name: user.company_name,
      },
      created_at: user.created_at,
    });
  } catch (error) {
    res.status(500).json({
      message: "服务器暂时无法获取用户详情数据",
    });
  }

  // const user = users.find((u) => u.id === id);
  // if (!user) {
  //   return res.status(404).json({
  //     message: "用户不存在",
  //   });
  // }
  // res.json(user);
});

// 新增用户
// app.post("/api/users",(req,res)=>{
//     const {name,email,phone,website,company} = req.body || {};
//     if(!name ||!email){
//         return res.status(400).json({
//             message:"姓名和邮箱不能为空"
//         })
//     }
//     const newUser = {
//         id:Math.max(...users.map((user)=>user.id),0)+1,
//         name:name.trim(),
//         email:email.trim(),
//         phone:phone?phone.trim():"",
//         website:website?website.trim():"",
//         company:{
//             name:company?.name?company?.name?.trim():""
//         }
//     }
//     users.push(newUser)
//     res.status(201).json(newUser)
// })

// 新增用户
// app.post("/api/users", (req, res) => {
//   const { name, email, phone, website, company } = req.body || {};
//   if (typeof name !== "string" || typeof email !== "string") {
//     return res.status(400).json({
//       message: "姓名和邮箱必须是文本",
//     });
//   }

//   // const trimmedName = name.trim();
//   // const trimmedEmail = email.trim();
//   //   if (!trimmedName || !trimmedEmail) {
//   //   return res.status(400).json({
//   //     message: "姓名和邮箱不能为空",
//   //   });
//   // }

//   const trimmedName = cleanText(name, 50);
//   const trimmedEmail = cleanText(email, 50);
//   if (!trimmedName || !trimmedEmail) {
//     return res.status(400).json({
//       message: "姓名和邮箱不能为空",
//     });
//   }

//   if (!isValidEmail(trimmedEmail)) {
//     return res.status(400).json({
//       message: "邮箱格式不正确",
//     });
//   }

//   const newUser = {
//     id: Math.max(...users.map((user) => user.id), 0) + 1,
//     name: trimmedName,
//     email: trimmedEmail,
//     phone: typeof phone === "string" ? phone.trim() : "",
//     website: typeof website === "string" ? website.trim() : "",
//     company: {
//       name:
//         typeof company?.name === "string" ? company.name.trim() : "未填写公司",
//     },
//   };

//   users.push(newUser);
//   return res.status(201).json(newUser);
// });

// 新增用户改为连接数据库
app.post("/api/users", authenticateToken, async (req, res) => {
  const { name, email, phone, website, company } = req.body || {};
  if (typeof name !== "string" || typeof email !== "string") {
    return res.status(400).json({
      message: "姓名和邮箱必须是文本",
    });
  }
  const trimmedName = cleanText(name, 50);
  const trimmedEmail = cleanText(email, 50);
  if (!trimmedName || !trimmedEmail) {
    return res.status(400).json({
      message: "姓名和邮箱不能为空",
    });
  }

  if (!isValidEmail(trimmedEmail)) {
    return res.status(400).json({
      message: "邮箱格式不正确",
    });
  }

  try {
    const user = await prisma.users.create({
      data: {
        name: trimmedName,
        email: trimmedEmail,
        phone: cleanText(phone, 30),
        website: cleanText(website, 120),
        company_name: cleanText(company?.name, 100) || "",
      },
    });
    return res.status(201).json({
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      website: user.website,
      company: {
        name: user.company_name,
      },
      created_at: user.created_at,
    });
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({
        message: "邮箱已存在",
      });
    }
    return res.status(500).json({
      message: "新增用户失败，请稍后重试",
    });
  }
});

//删除接口
// app.delete("/api/users/:id", (req, res) => {
//   const id = Number(req.params.id);
//   if (!Number.isInteger(id) || id < 1) {
//     return res.status(400).json({
//       message: "用户id必须是整数",
//     });
//   }
//   const index = users.findIndex((user) => user.id === id);
//   if (index === -1) {
//     return res.status(404).json({
//       message: "用户不存在",
//     });
//   }
//   users.splice(index, 1);
//   return res.status(204).send(); //表示删除成功，但是没有响应体 不需要解析JSON
// });

// 删除接口 迁移到数据库
app.delete("/api/users/:id", authenticateToken, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({
      message: "用户id必须是整数",
    });
  }

  try {
    await prisma.users.delete({
      where: { id },
    });
    return res.status(204).send();
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({
        message: "用户不存在",
      });
    }
    console.error("DELETE 用户失败:", error);
    return res.status(500).json({
      message: "删除用户失败，请稍后重试",
    });
  }
});

// 修改接口 patch方法
// app.patch("/api/users/:id", (req, res) => {
//   const id = Number(req.params.id);
//   if (!Number.isInteger(id) || id < 1) {
//     return res.status(400).json({
//       message: "用户ID必须是正整数",
//     });
//   }

//   // const user = users.find((item) => item.id === id);
//   const index = users.findIndex((item) => item.id === id);
//   const user = users[index];
//   const updateUser = {
//     ...user,
//     company: { ...user.company },
//   };

//   if (!user) {
//     return res.status(404).json({
//       message: "用户不存在",
//     });
//   }

//   const { name, email, phone, website, company } = req.body || {};

//   if (
//     (name !== undefined && typeof name !== "string") ||
//     (email !== undefined && typeof email !== "string") ||
//     (phone !== undefined && typeof phone !== "string") ||
//     (website !== undefined && typeof website !== "string")
//   ) {
//     return res.status(400).json({
//       message: "用户资料必须是文本",
//     });
//   }
//   if (name !== undefined) {
//     const value = cleanText(name, 50);
//     if (!value) {
//       return res.status(400).json({ message: "姓名不能为空" });
//     }
//     updateUser.name = value;
//   }

//   if (email !== undefined) {
//     const value = cleanText(email, 50);
//     if (!isValidEmail(value)) {
//       return res.status(400).json({ message: "邮件格式不正确" });
//     }
//     updateUser.email = value;
//   }
//   if (phone !== undefined) updateUser.phone = cleanText(phone, 30);
//   if (website !== undefined) updateUser.website = cleanText(website, 120);
//   if (company !== undefined) {
//     if (typeof company?.name !== "string") {
//       return res.status(400).json({
//         message: "公司名称必须是文本",
//       });
//     }
//     updateUser.company = {
//       name: company?.name.trim() || "",
//     };
//   }
//   users[index] = updateUser;
//   return res.json(updateUser);
// });

// 修改接口 使用数据库
app.patch("/api/users/:id", authenticateToken, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({
      message: "用户ID必须是正整数",
    });
  }

  const { name, email, phone, website, company } = req.body || {};

  if (
    (name !== undefined && typeof name !== "string") ||
    (email !== undefined && typeof email !== "string") ||
    (phone !== undefined && typeof phone !== "string") ||
    (website !== undefined && typeof website !== "string")
  ) {
    return res.status(400).json({
      message: "用户资料必须是文本",
    });
  }
  const updateUser = {};
  if (name !== undefined) {
    const value = cleanText(name, 50);
    if (!value) {
      return res.status(400).json({ message: "姓名不能为空" });
    }
    updateUser.name = value;
  }

  if (email !== undefined) {
    const value = cleanText(email, 50);
    if (!isValidEmail(value)) {
      return res.status(400).json({ message: "邮件格式不正确" });
    }
    updateUser.email = value;
  }
  if (phone !== undefined) updateUser.phone = cleanText(phone, 30);
  if (website !== undefined) updateUser.website = cleanText(website, 120);
  if (company !== undefined) {
    if (typeof company?.name !== "string") {
      return res.status(400).json({
        message: "公司名称必须是文本",
      });
    }
    updateUser.company_name = cleanText(company.name, 100);
  }
  if (Object.keys(updateUser).length === 0) {
    return res.status(400).json({
      message: "没有可更新的字段",
    });
  }

  try {
    const user = await prisma.users.update({
      where: { id },
      data: updateUser,
    });
    return res.json({
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      website: user.website,
      company: {
        name: user.company_name,
      },
      created_at: user.created_at,
    });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({
        message: "用户不存在",
      });
    }
    if (error.code === "P2002") {
      return res.status(409).json({
        message: "邮箱已被其他用户使用",
      });
    }
    return res.status(500).json({
      message: "修改用户失败，请稍后重试",
    });
  }
});

//聊天接口
app.post("/api/ai/chat", authenticateToken, async (req, res) => {
  const { message } = req.body || {};
  if (typeof message !== "string") {
    return res.status(400).json({
      message: "消息必须是文本",
    });
  }
  const cleanMessage = message.trim().slice(0, 1000);
  if (!cleanMessage) {
    return res.status(400).json({
      message: "提问内容不能为空",
    });
  }

  if (!LLM_API_URL || !LLM_API_KEY || !LLM_MODEL) {
    return res.status(500).json({
      message: "AI服务未配置",
    });
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000); // 30秒超时
  try {
    const response = await fetch(LLM_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${LLM_API_KEY}`,
      },
      body: JSON.stringify({
        model: LLM_MODEL,
        messages: [
          {
            role: "system",
            content:
              "你是碳排放数据与固定源监测助手，回答简洁准确；不确定时请说明。",
          },
          { role: "user", content: cleanMessage },
        ],
        temperature: 0.3,
      }),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    const data = await response.json();
    if (!response.ok) {
      console.error("AI服务请求失败:", response.status, data);
      return res.status(502).json({
        message: "AI服务暂不可用",
      });
    }

    const reply = data.choices?.[0]?.message?.content || "";
    //把本轮问答写入数据库，绑定当前登录用户
    try{
      await prisma.chat_messages.create({
        data: {
          user_id: req.user.id,
          question: cleanMessage,
          answer: reply
        }
      });
    }catch(saveError){
      console.error("保存聊天记录失败:", saveError);
    }

    return res.json({
      reply,
    });
  } catch (error) {
    clearTimeout(timeoutId);
    if (error.name === "AbortError") {
      return res.status(504).json({
        message: "AI服务请求超时，请稍后重试",
      });
    }
    console.error("AI服务请求失败:", error);
    return res.status(502).json({
      message: "AI服务请求失败，请稍后重试",
    });
  }
});

// 获取当前登录用户的对话历史
app.get("/api/ai/history", authenticateToken, async (req, res) => {
  try {
    const messages = await prisma.chat_messages.findMany({
      where: {
        user_id: req.user.id, //保证只查自己的记录
      },
      orderBy: {
        created_at: "desc",
      },
      take: 50, // 只取最近50条记录
    });
    return res.json(
      messages.reverse().map((item) => ({
        id: item.id,
        question: item.question,
        answer: item.answer,
        created_at: item.created_at,
      }))
    );
  } catch (error) {
    console.error("获取对话历史失败:", error);
    return res.status(500).json({
      message: "获取对话历史失败，请稍后重试",
    });
  }
});

// app.listen(PORT, () => {
//   console.log(`Server is running on http://localhost:${PORT}`);
// });

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
  });
}

module.exports = app;