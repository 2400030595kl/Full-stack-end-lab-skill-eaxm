import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import nodemailer from "nodemailer";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataFile = path.join(__dirname, "data.json");
const envFile = path.join(path.dirname(__dirname), ".env");
const port = Number(process.env.PORT || 3001);

async function loadEnvFile() {
  try {
    const raw = await fs.readFile(envFile, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) {
        continue;
      }

      const separatorIndex = trimmed.indexOf("=");
      if (separatorIndex === -1) {
        continue;
      }

      const key = trimmed.slice(0, separatorIndex).trim();
      const value = trimmed.slice(separatorIndex + 1).trim().replace(/^['"]|['"]$/g, "");

      if (!process.env[key]) {
        process.env[key] = value;
      }
    }
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") {
      return;
    }

    throw error;
  }
}

function json(response, statusCode, data) {
  response.writeHead(statusCode, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  });
  response.end(JSON.stringify(data));
}

async function readData() {
  const raw = await fs.readFile(dataFile, "utf8");
  return JSON.parse(raw);
}

async function writeData(data) {
  await fs.writeFile(dataFile, JSON.stringify(data, null, 2));
}

async function parseBody(request) {
  const chunks = [];

  for await (const chunk of request) {
    chunks.push(chunk);
  }

  if (chunks.length === 0) {
    return {};
  }

  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

function buildStats(events, participants) {
  return {
    totalEvents: events.length,
    upcomingEvents: events.filter((event) => event.status === "upcoming").length,
    totalParticipants: participants.length,
    confirmedParticipants: participants.filter((participant) => participant.status === "confirmed").length,
  };
}

function buildUser(email) {
  const displayName = email.split("@")[0].replace(/[._-]+/g, " ").trim();
  const name = displayName ? displayName.replace(/\b\w/g, (char) => char.toUpperCase()) : "Admin User";

  return {
    id: "1",
    name,
    email,
    role: "admin",
  };
}

function getMailConfig() {
  return {
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT || 465),
    secure: String(process.env.SMTP_SECURE || "true") === "true",
    user: process.env.SMTP_USER || "",
    pass: process.env.SMTP_PASS || "",
    from: process.env.MAIL_FROM || process.env.SMTP_USER || "",
  };
}

async function sendLoginEmail(user) {
  const mailConfig = getMailConfig();

  if (!mailConfig.user || !mailConfig.pass || !mailConfig.from) {
    return {
      attempted: false,
      sent: false,
      message: "Login succeeded, but email is not configured on the backend yet.",
    };
  }

  const transporter = nodemailer.createTransport({
    host: mailConfig.host,
    port: mailConfig.port,
    secure: mailConfig.secure,
    auth: {
      user: mailConfig.user,
      pass: mailConfig.pass,
    },
  });

  const loginTime = new Date().toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  try {
    await transporter.sendMail({
      from: mailConfig.from,
      to: user.email,
      subject: "Login Alert",
      text: `Hello ${user.name},\n\nA login to your Activities account was detected.\n\nEmail: ${user.email}\nRole: ${user.role}\nLogin Time: ${loginTime}\n\nIf this was you, no action is needed.`,
      html: `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#0f172a;max-width:600px;">
        <h2 style="color:#4f46e5;">Login Alert</h2>
        <p>Hello <strong>${user.name}</strong>,</p>
        <p>A login to your Activities account was detected.</p>
        <table style="border-collapse:collapse;width:100%;margin:16px 0;">
          <tr><td style="padding:8px;border:1px solid #cbd5e1;"><strong>Email</strong></td><td style="padding:8px;border:1px solid #cbd5e1;">${user.email}</td></tr>
          <tr><td style="padding:8px;border:1px solid #cbd5e1;"><strong>Role</strong></td><td style="padding:8px;border:1px solid #cbd5e1;">${user.role}</td></tr>
          <tr><td style="padding:8px;border:1px solid #cbd5e1;"><strong>Login Time</strong></td><td style="padding:8px;border:1px solid #cbd5e1;">${loginTime}</td></tr>
        </table>
        <p>If this was you, no action is needed.</p>
      </div>`,
    });

    return {
      attempted: true,
      sent: true,
      message: `Login alert email sent to ${user.email}.`,
    };
  } catch (error) {
    console.error("Login email failed:", error);
    return {
      attempted: true,
      sent: false,
      message: "Login succeeded, but the email notification could not be sent.",
    };
  }
}

async function sendRegistrationEmail(participant, event) {
  const mailConfig = getMailConfig();

  if (!mailConfig.user || !mailConfig.pass || !mailConfig.from) {
    return {
      attempted: false,
      sent: false,
      message: "Registration saved, but email is not configured on the backend yet.",
    };
  }

  const transporter = nodemailer.createTransport({
    host: mailConfig.host,
    port: mailConfig.port,
    secure: mailConfig.secure,
    auth: {
      user: mailConfig.user,
      pass: mailConfig.pass,
    },
  });

  const registeredDate = new Date(participant.registeredAt).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  try {
    await transporter.sendMail({
      from: mailConfig.from,
      to: participant.email,
      subject: `Registration Confirmed: ${event.title}`,
      text: `Hello ${participant.name},\n\nYour registration for ${event.title} is confirmed.\n\nEvent Date: ${event.date}\nCategory: ${event.category}\nStatus: ${participant.status}\nRegistered At: ${registeredDate}\n\nThank you.`,
      html: `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#0f172a;max-width:600px;">
        <h2 style="color:#4f46e5;">Registration Confirmed</h2>
        <p>Hello <strong>${participant.name}</strong>,</p>
        <p>Your registration for <strong>${event.title}</strong> has been confirmed.</p>
        <table style="border-collapse:collapse;width:100%;margin:16px 0;">
          <tr><td style="padding:8px;border:1px solid #cbd5e1;"><strong>Event</strong></td><td style="padding:8px;border:1px solid #cbd5e1;">${event.title}</td></tr>
          <tr><td style="padding:8px;border:1px solid #cbd5e1;"><strong>Date</strong></td><td style="padding:8px;border:1px solid #cbd5e1;">${event.date}</td></tr>
          <tr><td style="padding:8px;border:1px solid #cbd5e1;"><strong>Category</strong></td><td style="padding:8px;border:1px solid #cbd5e1;">${event.category}</td></tr>
          <tr><td style="padding:8px;border:1px solid #cbd5e1;"><strong>Status</strong></td><td style="padding:8px;border:1px solid #cbd5e1;">${participant.status}</td></tr>
          <tr><td style="padding:8px;border:1px solid #cbd5e1;"><strong>Registered At</strong></td><td style="padding:8px;border:1px solid #cbd5e1;">${registeredDate}</td></tr>
        </table>
        <p>Thank you.</p>
      </div>`,
    });

    return {
      attempted: true,
      sent: true,
      message: `Confirmation email sent to ${participant.email}.`,
    };
  } catch (error) {
    console.error("Registration email failed:", error);
    return {
      attempted: true,
      sent: false,
      message: "Registration saved, but the confirmation email could not be sent.",
    };
  }
}

const server = createServer(async (request, response) => {
  const requestUrl = new URL(request.url || "/", `http://${request.headers.host}`);
  const { pathname } = requestUrl;

  if (request.method === "OPTIONS") {
    response.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    });
    response.end();
    return;
  }

  try {
    if (request.method === "GET" && pathname === "/api/health") {
      json(response, 200, { ok: true, mailConfigured: Boolean(getMailConfig().user && getMailConfig().pass && getMailConfig().from) });
      return;
    }

    if (request.method === "POST" && pathname === "/api/auth/login") {
      const { email, password } = await parseBody(request);

      if (!email || !password) {
        json(response, 400, { message: "Email and password are required." });
        return;
      }

      if (password !== "admin123") {
        json(response, 401, { message: "Invalid credentials." });
        return;
      }

      const user = buildUser(email);
      const emailStatus = await sendLoginEmail(user);
      json(response, 200, { user, email: emailStatus });
      return;
    }

    if (request.method === "GET" && pathname === "/api/events") {
      const { events } = await readData();
      json(response, 200, events);
      return;
    }

    if (request.method === "POST" && pathname === "/api/events") {
      const data = await readData();
      const event = await parseBody(request);
      const newEvent = {
        id: randomUUID(),
        title: event.title,
        date: event.date,
        category: event.category,
        description: event.description || "",
        participantsCount: Number(event.participantsCount || 0),
        capacity: Number(event.capacity || 0),
        status: event.status,
      };

      data.events.unshift(newEvent);
      await writeData(data);
      json(response, 201, newEvent);
      return;
    }

    if (request.method === "PUT" && pathname.startsWith("/api/events/")) {
      const eventId = pathname.split("/").pop();
      const updates = await parseBody(request);
      const data = await readData();
      const index = data.events.findIndex((event) => event.id === eventId);

      if (index === -1) {
        json(response, 404, { message: "Event not found." });
        return;
      }

      const nextEvent = {
        ...data.events[index],
        ...updates,
        capacity: Number(updates.capacity ?? data.events[index].capacity),
        participantsCount: Number(updates.participantsCount ?? data.events[index].participantsCount),
      };

      if (nextEvent.participantsCount > nextEvent.capacity) {
        json(response, 400, { message: "Capacity cannot be lower than registered participants." });
        return;
      }

      data.events[index] = nextEvent;
      await writeData(data);
      json(response, 200, nextEvent);
      return;
    }

    if (request.method === "DELETE" && pathname.startsWith("/api/events/")) {
      const eventId = pathname.split("/").pop();
      const data = await readData();
      const exists = data.events.some((event) => event.id === eventId);

      if (!exists) {
        json(response, 404, { message: "Event not found." });
        return;
      }

      data.events = data.events.filter((event) => event.id !== eventId);
      data.participants = data.participants.filter((participant) => participant.eventId !== eventId);
      await writeData(data);
      json(response, 200, { success: true });
      return;
    }

    if (request.method === "GET" && pathname === "/api/participants") {
      const { participants } = await readData();
      json(response, 200, participants);
      return;
    }

    if (request.method === "POST" && pathname === "/api/participants") {
      const payload = await parseBody(request);
      const data = await readData();
      const event = data.events.find((item) => item.id === payload.eventId);

      if (!event) {
        json(response, 404, { message: "Event not found." });
        return;
      }

      if (event.participantsCount >= event.capacity) {
        json(response, 400, { message: "Event is at full capacity." });
        return;
      }

      const participant = {
        id: randomUUID(),
        name: payload.name,
        email: payload.email,
        eventId: payload.eventId,
        registeredAt: payload.registeredAt || new Date().toISOString(),
        status: payload.status || "confirmed",
      };

      data.participants.unshift(participant);
      event.participantsCount += 1;
      await writeData(data);
      const emailStatus = await sendRegistrationEmail(participant, event);
      json(response, 201, { participant, email: emailStatus });
      return;
    }

    if (request.method === "DELETE" && pathname.startsWith("/api/participants/")) {
      const participantId = pathname.split("/").pop();
      const data = await readData();
      const participant = data.participants.find((item) => item.id === participantId);

      if (!participant) {
        json(response, 404, { message: "Participant not found." });
        return;
      }

      const event = data.events.find((item) => item.id === participant.eventId);
      if (event && event.participantsCount > 0) {
        event.participantsCount -= 1;
      }

      data.participants = data.participants.filter((item) => item.id !== participantId);
      await writeData(data);
      json(response, 200, { success: true });
      return;
    }

    if (request.method === "GET" && pathname === "/api/stats") {
      const data = await readData();
      json(response, 200, buildStats(data.events, data.participants));
      return;
    }

    json(response, 404, { message: "Route not found." });
  } catch (error) {
    console.error(error);
    json(response, 500, { message: "Internal server error." });
  }
});

await loadEnvFile();
server.listen(port, () => {
  console.log(`Backend running on http://localhost:${port}`);
});
