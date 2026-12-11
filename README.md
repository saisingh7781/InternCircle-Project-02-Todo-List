# TaskFlow – Interactive To-Do List with LocalStorage

A modern, responsive task management web application developed as **Project 02** of the InternCircle Full Stack Web Development Internship.

TaskFlow helps users organize their daily activities, manage priorities, track deadlines and monitor productivity through a clean and interactive dashboard.

## ✨ Features

### Core Task Management
- Add new tasks using the Add button or Enter key.
- Mark tasks as completed or active.
- Delete individual tasks.
- Edit existing tasks inline.
- Automatically save tasks using browser LocalStorage.

### Advanced Task Management
- Assign High, Medium and Low priorities.
- Set individual task due dates.
- Identify tasks due today and overdue tasks.
- Search tasks using keywords.
- Sort tasks by newest, priority and due date.
- Filter tasks by All, Active and Completed.

### Productivity Dashboard
- Display total task count.
- Track tasks due today.
- Calculate completion percentage.
- Display remaining tasks.
- Clear all completed tasks.

### User Experience
- Light and Dark theme switching.
- Dynamic current date display.
- Responsive design for desktop and mobile.
- Interactive controls and visual indicators.
- Persistent data across browser refreshes.

## 🛠️ Technologies Used

- HTML5 – Application structure
- CSS3 – Responsive styling and visual design
- JavaScript – DOM manipulation and application logic
- LocalStorage – Browser-based data persistence

## 📂 Project Structure

```text
InternCircle-Project-02-Todo-List/
│
├── index.html
├── style.css
├── app.js
└── README.md
```

## 🚀 How to Run Locally

1. Clone this repository.
2. Open the project folder in Visual Studio Code.
3. Install the Live Server extension.
4. Right-click `index.html`.
5. Select **Open with Live Server**.
6. Start adding and managing your tasks.

## 💾 LocalStorage Implementation

TaskFlow maintains its application state in a JavaScript array.

The `JSON.stringify()` method converts task data into JSON text before saving it in LocalStorage.

When the application starts, `JSON.parse()` retrieves the stored information and restores the task array. Error handling with `try...catch` helps prevent corrupted storage data from breaking the application.

This allows users to retain their tasks even after refreshing or reopening the browser.

## 🎯 Learning Outcomes

Through this project, I strengthened my understanding of:

- JavaScript DOM manipulation.
- Event listeners and event delegation.
- Keyboard and form events.
- JavaScript arrays and objects.
- State management and dynamic rendering.
- Browser LocalStorage and JSON operations.
- Responsive web design.
- Building interactive frontend applications.

## 👨‍💻 Developed By

**Sairathnam J**

Second-Year Electronics and Communication Engineering Student  
MIT, Anna University, Chennai

**Internship:** InternCircle – Full Stack Web Development  
**Project:** Project 02 – Interactive To-Do List with LocalStorage
