# Employee Management & Analytics System

A production-inspired full-stack Employee Management System built with **FastAPI, React, TypeScript, and MySQL**, featuring secure authentication, employee & department management, project and task tracking, and an analytics dashboard powered by SQL.

> **Tech Stack:** FastAPI • SQLAlchemy • MySQL • React • TypeScript • Tailwind CSS • JWT Authentication

---
## Entity Relationship Diagram

<p align="center">
  <img src="docs/er_diagram.png" alt="ER Diagram" width="900"/>
</p>

## Features

### 🔐 Authentication
- User Registration & Login
- JWT Authentication
- Protected Routes
- bcrypt Password Hashing

### 🏢 Department Management
- Complete CRUD Operations
- Active / Inactive Status
- Search & Filtering
- Employee Count
- Pagination & Sorting

### 👨‍💼 Employee Management
- Complete CRUD Operations
- Department Assignment
- Search by Name
- Salary Range Filtering
- Department Filtering
- Joining Date Filtering
- Pagination & Sorting

### 📁 Project & Task Management
- Project CRUD
- Assign Employees to Projects
- Project Member Roles
- Task Creation & Assignment
- Task Status & Priority Tracking
- Deadlines & Progress Tracking

### 📊 Analytics Dashboard
- Total Employees
- Total Departments
- Total Projects
- Average Salary
- Employees per Department
- Salary Distribution
- Active vs Inactive Departments
- Employees Joined Per Year
- Recently Joined Employees

---

## SQL Concepts Demonstrated

- INNER JOIN & LEFT JOIN
- Aggregate Functions (`COUNT`, `SUM`, `AVG`, `MIN`, `MAX`)
- GROUP BY
- ORDER BY
- LIMIT & OFFSET (Pagination)
- Subqueries
- Foreign Keys & Referential Integrity
- One-to-Many Relationships
- Many-to-Many Relationships
- Junction Tables
- Indexing
- Raw SQL for Analytics
- SQLAlchemy ORM for CRUD Operations

---

## Tech Stack

| Layer | Technologies |
|--------|--------------|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, React Router, Axios, Chart.js |
| Backend | FastAPI, SQLAlchemy 2, Pydantic v2, PyJWT, bcrypt |
| Database | MySQL 8 |

---

## Database Design

The application follows a relational database design consisting of:

- Users
- Departments
- Employees
- Projects
- Employee_Projects (Junction Table)
- Tasks

Relationships:

- Department → Employees (One-to-Many)
- Employees ↔ Projects (Many-to-Many)
- Project → Tasks (One-to-Many)
- Employee → Tasks (One-to-Many)

---

## Architecture

```
React + TypeScript
        │
      Axios
        │
FastAPI REST API
        │
 SQLAlchemy ORM
        │
      MySQL
```

---

## Project Structure

```
Empmanagement/
├── backend/
│   ├── api/
│   ├── core/
│   ├── db/
│   ├── models/
│   ├── schemas/
│   └── main.py
│
└── frontend/
    ├── api/
    ├── components/
    ├── context/
    ├── hooks/
    ├── layouts/
    ├── pages/
    └── routes/
```

---

## REST API Modules

- Authentication
- Departments
- Employees
- Projects
- Project Members
- Tasks
- Analytics

---

## Highlights

- Production-inspired layered architecture
- RESTful API design
- Secure JWT Authentication
- Relational database modeling
- Advanced SQL queries and analytics
- Raw SQL + SQLAlchemy ORM
- Responsive React frontend
- Search, Filtering, Pagination & Sorting
- Interactive Charts & Dashboard
