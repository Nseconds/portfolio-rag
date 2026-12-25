# JARVIS API Documentation

This document specifies the endpoints for **Completion**, **History**, and **Confirm** APIs.

---

## 1. Completion API

Gets a text completion response from JARVIS based on the user's input message.

* **URL**: `/api/completion`
* **Method**: `POST`
* **Headers**:
  ```http
  Content-Type: application/json
  ```
* **Request Body**:
  ```json
  {
    "message": "Hello Jarvis, can you help me?"
  }
  ```
* **Response (200 OK)**:
  ```json
  {
    "reply": "Hello! I am ready to assist you. How can I help you today?"
  }
  ```

---


* **Response when JARVIS wants to change something on the computer** (open an app, create a folder): nothing runs yet. Confirm it with the Confirm API.
  ```json
  {
    "reply": "Shall I run open_application (app_name=notepad)? Please confirm.",
    "pending_action": {"action_id": "act_9f8e7d6c", "tool": "open_application", "args": {"app_name": "notepad"}}
  }
  ```

---

## 2. History API

Retrieves the conversation log history from the local database.

* **URL**: `/api/history`
* **Method**: `GET`
* **Headers**:
  ```http
  Content-Type: application/json
  ```
* **Request Body**: None
* **Response (200 OK)**:
  ```json
  [
    {
      "id": 1,
      "role": "user",
      "content": "Hello Jarvis",
      "timestamp": "2026-08-05 11:33:09"
    },
    {
      "id": 2,
      "role": "assistant",
      "content": "Hello! How can I assist you today?",
      "timestamp": "2026-08-05 11:33:12"
    }
  ]
  ```

---

## 3. Confirm API

Confirms or rejects a pending system action or tool execution initiated by JARVIS.

* **URL**: `/api/confirm`
* **Method**: `POST`
* **Headers**:
  ```http
  Content-Type: application/json
  ```
* **Request Body**:
  ```json
  {
    "action_id": "act_9f8e7d6c",
    "confirmed": true
  }
  ```
* **Response (200 OK)**:
  ```json
  {
    "status": "success",
    "message": "Action confirmed and executed successfully."
  }
  ```
