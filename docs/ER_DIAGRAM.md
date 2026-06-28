# Employee Management — Entity Relationship Diagram

This document describes the data model for the **`employee_db`** database, running on **MySQL 8.0 (InnoDB, charset utf8mb4)**.

The model comprises **6 entities**: `users`, `departments`, `employees`, `projects`, `employee_projects`, and `tasks`.

## ER Diagram (Mermaid)

```mermaid
erDiagram
    USERS {
        int id PK "INT, NOT NULL, AUTO_INCREMENT"
        varchar email UK "VARCHAR(255), NOT NULL, UNIQUE"
        varchar hashed_password "VARCHAR(255), NOT NULL, bcrypt hash"
        varchar role "VARCHAR(50), NOT NULL, DEFAULT 'employee'"
        tinyint is_active "TINYINT(1), NOT NULL, DEFAULT 1 (boolean)"
        timestamp created_at "TIMESTAMP, NOT NULL, DEFAULT CURRENT_TIMESTAMP"
    }

    DEPARTMENTS {
        int id PK "INT, NOT NULL, AUTO_INCREMENT"
        varchar name UK "VARCHAR(100), NOT NULL, UNIQUE"
        varchar description "VARCHAR(255), NULL"
        varchar lead_name "VARCHAR(100), NULL"
        varchar location "VARCHAR(100), NULL"
        tinyint is_active "TINYINT(1), NOT NULL, DEFAULT 1 (soft enable/disable)"
        timestamp created_at "TIMESTAMP, NOT NULL, DEFAULT CURRENT_TIMESTAMP"
    }

    EMPLOYEES {
        int id PK "INT, NOT NULL, AUTO_INCREMENT"
        varchar name "VARCHAR(100), NOT NULL, indexed"
        varchar email UK "VARCHAR(255), NOT NULL, UNIQUE"
        decimal salary "DECIMAL(10,2), NOT NULL"
        date joining_date "DATE, NOT NULL"
        int department_id FK "INT, NOT NULL, FK -> departments.id"
        timestamp created_at "TIMESTAMP, NOT NULL, DEFAULT CURRENT_TIMESTAMP"
    }

    PROJECTS {
        int id PK "INT, NOT NULL, AUTO_INCREMENT"
        varchar name "VARCHAR(150), NOT NULL, indexed (not unique)"
        varchar description "VARCHAR(255), NULL"
        varchar status "VARCHAR(20), NOT NULL, DEFAULT 'planning', indexed"
        date start_date "DATE, NULL"
        date end_date "DATE, NULL"
        timestamp created_at "TIMESTAMP, NOT NULL, DEFAULT CURRENT_TIMESTAMP"
    }

    EMPLOYEE_PROJECTS {
        int employee_id PK,FK "INT, NOT NULL, composite PK part + FK -> employees.id"
        int project_id PK,FK "INT, NOT NULL, composite PK part + FK -> projects.id"
        varchar role "VARCHAR(50), NOT NULL, DEFAULT 'Member'"
        timestamp assigned_at "TIMESTAMP, NOT NULL, DEFAULT CURRENT_TIMESTAMP"
    }

    TASKS {
        int id PK "INT, NOT NULL, AUTO_INCREMENT"
        int project_id FK "INT, NOT NULL, FK -> projects.id"
        int assigned_employee_id FK "INT, NULL, FK -> employees.id (optional)"
        varchar title "VARCHAR(200), NOT NULL"
        varchar description "VARCHAR(1000), NULL"
        varchar priority "VARCHAR(10), NOT NULL, DEFAULT 'medium'"
        varchar status "VARCHAR(20), NOT NULL, DEFAULT 'not_started', indexed"
        date start_date "DATE, NULL"
        date deadline "DATE, NULL"
        date estimated_end_date "DATE, NULL"
        timestamp created_at "TIMESTAMP, NOT NULL, DEFAULT CURRENT_TIMESTAMP"
        timestamp updated_at "TIMESTAMP, NOT NULL, DEFAULT CURRENT_TIMESTAMP ON UPDATE"
    }

    DEPARTMENTS ||--o{ EMPLOYEES : "employs (RESTRICT)"
    EMPLOYEES ||--o{ EMPLOYEE_PROJECTS : "member of"
    PROJECTS ||--o{ EMPLOYEE_PROJECTS : "has member"
    PROJECTS ||--o{ TASKS : "contains (CASCADE)"
    EMPLOYEES |o--o{ TASKS : "assigned (SET NULL, optional)"
```

## Entities & Attributes

### USERS

> Authentication accounts (login). Standalone — NOT linked to employees.

| Column | Type | Null | Key | Default | Notes |
|---|---|---|---|---|---|
| id | INT | NO | PRI | — | auto_increment |
| email | VARCHAR(255) | NO | UNI | — | unique login identifier |
| hashed_password | VARCHAR(255) | NO | — | — | bcrypt hash |
| role | VARCHAR(50) | NO | — | `employee` | app-defined role |
| is_active | TINYINT(1) | NO | — | `1` | boolean |
| created_at | TIMESTAMP | NO | — | `CURRENT_TIMESTAMP` | — |

### DEPARTMENTS

> Company departments.

| Column | Type | Null | Key | Default | Notes |
|---|---|---|---|---|---|
| id | INT | NO | PRI | — | auto_increment |
| name | VARCHAR(100) | NO | UNI | — | unique |
| description | VARCHAR(255) | YES | — | — | — |
| lead_name | VARCHAR(100) | YES | — | — | — |
| location | VARCHAR(100) | YES | — | — | — |
| is_active | TINYINT(1) | NO | — | `1` | boolean (soft enable/disable) |
| created_at | TIMESTAMP | NO | — | `CURRENT_TIMESTAMP` | — |

### EMPLOYEES

> Employees; each belongs to one department.

| Column | Type | Null | Key | Default | Notes |
|---|---|---|---|---|---|
| id | INT | NO | PRI | — | auto_increment |
| name | VARCHAR(100) | NO | MUL | — | indexed (`idx_employee_name`) |
| email | VARCHAR(255) | NO | UNI | — | unique |
| salary | DECIMAL(10,2) | NO | — | — | — |
| joining_date | DATE | NO | — | — | — |
| department_id | INT | NO | MUL | — | FK → departments.id |
| created_at | TIMESTAMP | NO | — | `CURRENT_TIMESTAMP` | — |

### PROJECTS

> Projects with lifecycle status.

| Column | Type | Null | Key | Default | Notes |
|---|---|---|---|---|---|
| id | INT | NO | PRI | — | auto_increment |
| name | VARCHAR(150) | NO | MUL | — | indexed (not unique) |
| description | VARCHAR(255) | YES | — | — | — |
| status | VARCHAR(20) | NO | MUL | `planning` | indexed |
| start_date | DATE | YES | — | — | — |
| end_date | DATE | YES | — | — | — |
| created_at | TIMESTAMP | NO | — | `CURRENT_TIMESTAMP` | — |

### EMPLOYEE_PROJECTS

> JUNCTION table: many-to-many employees ↔ projects, carrying role + assigned_at.

| Column | Type | Null | Key | Default | Notes |
|---|---|---|---|---|---|
| employee_id | INT | NO | PRI | — | composite PK part + FK → employees.id |
| project_id | INT | NO | PRI | — | composite PK part + FK → projects.id |
| role | VARCHAR(50) | NO | — | `Member` | member role on project (free text) |
| assigned_at | TIMESTAMP | NO | — | `CURRENT_TIMESTAMP` | — |

### TASKS

> Tasks belonging to a project, optionally assigned to an employee.

| Column | Type | Null | Key | Default | Notes |
|---|---|---|---|---|---|
| id | INT | NO | PRI | — | auto_increment |
| project_id | INT | NO | MUL | — | FK → projects.id |
| assigned_employee_id | INT | YES | MUL | — | FK → employees.id (optional) |
| title | VARCHAR(200) | NO | — | — | — |
| description | VARCHAR(1000) | YES | — | — | — |
| priority | VARCHAR(10) | NO | — | `medium` | — |
| status | VARCHAR(20) | NO | MUL | `not_started` | indexed |
| start_date | DATE | YES | — | — | — |
| deadline | DATE | YES | — | — | — |
| estimated_end_date | DATE | YES | — | — | — |
| created_at | TIMESTAMP | NO | — | `CURRENT_TIMESTAMP` | — |
| updated_at | TIMESTAMP | NO | — | `CURRENT_TIMESTAMP` | ON UPDATE CURRENT_TIMESTAMP (auto-touch) |

## Relationships

| From | To | Type | Via FK column | ON DELETE | ON UPDATE | Identifying? | Notes |
|---|---|---|---|---|---|---|---|
| DEPARTMENTS | EMPLOYEES | 1:N | employees.department_id (`fk_employee_department`) | RESTRICT | CASCADE | No | A department cannot be deleted while employees reference it. |
| EMPLOYEES | EMPLOYEE_PROJECTS | 1:N | employee_projects.employee_id (`fk_ep_employee`) | CASCADE | NO ACTION | Yes | FK is part of the composite PK → identifying relationship. |
| PROJECTS | EMPLOYEE_PROJECTS | 1:N | employee_projects.project_id (`fk_ep_project`) | CASCADE | NO ACTION | Yes | FK is part of the composite PK → identifying relationship. |
| EMPLOYEES | PROJECTS | M:N | resolved via EMPLOYEE_PROJECTS (junction) | CASCADE (both legs) | NO ACTION | — | Many-to-many; deleting either side cascades the junction rows. |
| PROJECTS | TASKS | 1:N | tasks.project_id (`fk_task_project`) | CASCADE | NO ACTION | No | Deleting a project cascades its tasks. |
| EMPLOYEES | TASKS | 1:N (optional) | tasks.assigned_employee_id (`fk_task_employee`) | SET NULL | NO ACTION | No | Optional assignee; deleting an employee nulls the assignment. |
| USERS | — | — | — | — | — | — | **Standalone** authentication table — no FK to any other entity by design. |

## Indexes & Constraints

### USERS
- **Primary key:** `PRIMARY(id)`
- **Unique keys:** `email`
- **Secondary indexes:** none (beyond the unique `email` index)
- **Foreign keys:** none

### DEPARTMENTS
- **Primary key:** `PRIMARY(id)`
- **Unique keys:** `name`
- **Secondary indexes:** none (beyond the unique `name` index)
- **Foreign keys:** none

### EMPLOYEES
- **Primary key:** `PRIMARY(id)`
- **Unique keys:** `email`
- **Secondary indexes:** `idx_employee_department(department_id)`, `idx_employee_name(name)`
- **Foreign keys:** `fk_employee_department (department_id → departments.id)` ON DELETE RESTRICT, ON UPDATE CASCADE

### PROJECTS
- **Primary key:** `PRIMARY(id)`
- **Unique keys:** none
- **Secondary indexes:** `idx_project_name(name)`, `idx_project_status(status)`
- **Foreign keys:** none

### EMPLOYEE_PROJECTS
- **Primary key:** composite `PRIMARY(employee_id, project_id)`
- **Unique keys:** enforced by composite PK
- **Secondary indexes:** `fk_ep_project(project_id)`
- **Foreign keys:** `fk_ep_employee (employee_id → employees.id)` ON DELETE CASCADE; `fk_ep_project (project_id → projects.id)` ON DELETE CASCADE

### TASKS
- **Primary key:** `PRIMARY(id)`
- **Unique keys:** none
- **Secondary indexes:** `idx_task_project(project_id)`, `idx_task_employee(assigned_employee_id)`, `idx_task_status(status)`
- **Foreign keys:** `fk_task_project (project_id → projects.id)` ON DELETE CASCADE; `fk_task_employee (assigned_employee_id → employees.id)` ON DELETE SET NULL

## Application-level enums

These values are enforced at the application/API layer, not by DB constraints.

| Field | Allowed values | Default |
|---|---|---|
| `projects.status` | `planning`, `active`, `completed`, `on_hold` | `planning` |
| `tasks.priority` | `low`, `medium`, `high` | `medium` |
| `tasks.status` | `not_started`, `in_progress`, `on_hold`, `completed` | `not_started` |
| `users.role` | app-defined (e.g. `employee`, plus other roles) | `employee` |
| `employee_projects.role` | free text (no fixed set) | `Member` |

## Design Notes

- **`users` is a STANDALONE authentication table** — intentionally NOT linked to `employees` by a foreign key. This is a deliberate separate-users-table design decision: login accounts are decoupled from HR employee records, so authentication and the employee directory can evolve independently.
- **API-enforced (non-DB) invariant:** a task's `assigned_employee_id` must reference an employee who is a member of the task's project — i.e. a matching row must exist in `employee_projects (employee_id, project_id)`. This is enforced in the API layer, **not** as a database constraint.
- **`employee_projects` is the junction** implementing the employees ↔ projects many-to-many relationship; deleting either side cascades the junction rows.
- **Referential delete behavior:**
  - Deleting a **department** is **RESTRICTed** if any employees still reference it.
  - Deleting an **employee** **SET NULLs** their tasks' `assigned_employee_id` (and cascades their `employee_projects` rows).
  - Deleting a **project** **CASCADEs** its tasks and its `employee_projects` memberships.
- `tasks.updated_at` auto-touches on every row update via `ON UPDATE CURRENT_TIMESTAMP`.

## Alternative: DBML

```dbml
// Employee Management — employee_db (MySQL 8.0, InnoDB, utf8mb4)

Table users {
  id int [pk, increment]
  email varchar(255) [not null, unique]
  hashed_password varchar(255) [not null, note: 'bcrypt hash']
  role varchar(50) [not null, default: 'employee']
  is_active tinyint [not null, default: 1, note: 'boolean']
  created_at timestamp [not null, default: `CURRENT_TIMESTAMP`]
  Note: 'Standalone authentication table — intentionally NOT linked to employees.'
}

Table departments {
  id int [pk, increment]
  name varchar(100) [not null, unique]
  description varchar(255)
  lead_name varchar(100)
  location varchar(100)
  is_active tinyint [not null, default: 1, note: 'boolean soft enable/disable']
  created_at timestamp [not null, default: `CURRENT_TIMESTAMP`]
}

Table employees {
  id int [pk, increment]
  name varchar(100) [not null]
  email varchar(255) [not null, unique]
  salary decimal(10,2) [not null]
  joining_date date [not null]
  department_id int [not null]
  created_at timestamp [not null, default: `CURRENT_TIMESTAMP`]

  Indexes {
    department_id [name: 'idx_employee_department']
    name [name: 'idx_employee_name']
  }
}

Table projects {
  id int [pk, increment]
  name varchar(150) [not null]
  description varchar(255)
  status varchar(20) [not null, default: 'planning']
  start_date date
  end_date date
  created_at timestamp [not null, default: `CURRENT_TIMESTAMP`]

  Indexes {
    name [name: 'idx_project_name']
    status [name: 'idx_project_status']
  }
}

Table employee_projects {
  employee_id int [not null]
  project_id int [not null]
  role varchar(50) [not null, default: 'Member']
  assigned_at timestamp [not null, default: `CURRENT_TIMESTAMP`]

  Indexes {
    (employee_id, project_id) [pk]
    project_id [name: 'fk_ep_project']
  }
}

Table tasks {
  id int [pk, increment]
  project_id int [not null]
  assigned_employee_id int [note: 'optional']
  title varchar(200) [not null]
  description varchar(1000)
  priority varchar(10) [not null, default: 'medium']
  status varchar(20) [not null, default: 'not_started']
  start_date date
  deadline date
  estimated_end_date date
  created_at timestamp [not null, default: `CURRENT_TIMESTAMP`]
  updated_at timestamp [not null, default: `CURRENT_TIMESTAMP`, note: 'ON UPDATE CURRENT_TIMESTAMP']

  Indexes {
    project_id [name: 'idx_task_project']
    assigned_employee_id [name: 'idx_task_employee']
    status [name: 'idx_task_status']
  }
}

// Foreign keys
Ref fk_employee_department: employees.department_id > departments.id [delete: restrict, update: cascade]
Ref fk_ep_employee: employee_projects.employee_id > employees.id [delete: cascade]
Ref fk_ep_project: employee_projects.project_id > projects.id [delete: cascade]
Ref fk_task_project: tasks.project_id > projects.id [delete: cascade]
Ref fk_task_employee: tasks.assigned_employee_id > employees.id [delete: set null]
```
