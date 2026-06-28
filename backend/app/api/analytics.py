"""
Analytics routes.

These use RAW SQL (not the ORM) because the work is aggregation/reporting,
where reading the SQL directly is clearer. Each endpoint is a single efficient
aggregation query — no N+1. No user input is interpolated into the SQL.
"""

from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.schemas.analytics import (
    AnalyticsSummary,
    DepartmentCount,
    DepartmentStatus,
    RecentEmployee,
    SalaryBucket,
    YearCount,
)

router = APIRouter(
    prefix="/analytics",
    tags=["analytics"],
    dependencies=[Depends(get_current_user)],
)


@router.get("/summary", response_model=AnalyticsSummary)
def get_summary(db: Session = Depends(get_db)) -> AnalyticsSummary:
    """Top-level counts + salary stats in one query (scalar subqueries)."""
    sql = text(
        """
        SELECT
          (SELECT COUNT(*) FROM employees)                 AS total_employees,
          (SELECT COUNT(*) FROM departments)               AS total_departments,
          (SELECT COUNT(*) FROM projects)                  AS total_projects,
          COALESCE((SELECT AVG(salary) FROM employees), 0) AS average_salary,
          COALESCE((SELECT MAX(salary) FROM employees), 0) AS highest_salary,
          COALESCE((SELECT MIN(salary) FROM employees), 0) AS lowest_salary
        """
    )
    row = db.execute(sql).mappings().one()
    return AnalyticsSummary(**row)


@router.get("/employees-per-department", response_model=list[DepartmentCount])
def employees_per_department(db: Session = Depends(get_db)) -> list[DepartmentCount]:
    """COUNT + GROUP BY with a LEFT JOIN so empty departments show count 0."""
    sql = text(
        """
        SELECT d.name AS department, COUNT(e.id) AS employee_count
        FROM departments d
        LEFT JOIN employees e ON e.department_id = d.id
        GROUP BY d.id, d.name
        ORDER BY d.name
        """
    )
    return [DepartmentCount(**r) for r in db.execute(sql).mappings().all()]


@router.get("/salary-distribution", response_model=list[SalaryBucket])
def salary_distribution(db: Session = Depends(get_db)) -> list[SalaryBucket]:
    """Bucket employees into salary ranges.

    Each SUM(condition) counts rows where the condition is true (MySQL treats
    a boolean as 1/0). One row out, then we shape it into ordered buckets so
    every range is present even when empty.
    """
    sql = text(
        """
        SELECT
          COALESCE(SUM(salary < 25000), 0)                          AS b1,
          COALESCE(SUM(salary >= 25000 AND salary < 50000), 0)      AS b2,
          COALESCE(SUM(salary >= 50000 AND salary < 75000), 0)      AS b3,
          COALESCE(SUM(salary >= 75000 AND salary < 100000), 0)     AS b4,
          COALESCE(SUM(salary >= 100000), 0)                        AS b5
        FROM employees
        """
    )
    r = db.execute(sql).mappings().one()
    labels = ["0-25k", "25k-50k", "50k-75k", "75k-100k", "100k+"]
    keys = ["b1", "b2", "b3", "b4", "b5"]
    return [SalaryBucket(range=label, count=int(r[k])) for label, k in zip(labels, keys)]


@router.get("/department-status", response_model=DepartmentStatus)
def department_status(db: Session = Depends(get_db)) -> DepartmentStatus:
    """Active vs inactive department counts."""
    sql = text(
        """
        SELECT
          COALESCE(SUM(is_active = 1), 0) AS active,
          COALESCE(SUM(is_active = 0), 0) AS inactive
        FROM departments
        """
    )
    row = db.execute(sql).mappings().one()
    return DepartmentStatus(active=int(row["active"]), inactive=int(row["inactive"]))


@router.get("/employees-per-year", response_model=list[YearCount])
def employees_per_year(db: Session = Depends(get_db)) -> list[YearCount]:
    """Group employees by the YEAR of their joining_date."""
    sql = text(
        """
        SELECT YEAR(joining_date) AS year, COUNT(*) AS count
        FROM employees
        GROUP BY YEAR(joining_date)
        ORDER BY year
        """
    )
    return [YearCount(**r) for r in db.execute(sql).mappings().all()]


@router.get("/recent-employees", response_model=list[RecentEmployee])
def recent_employees(db: Session = Depends(get_db)) -> list[RecentEmployee]:
    """The 10 most recently joined employees (JOIN for department name)."""
    sql = text(
        """
        SELECT e.name, e.email, d.name AS department, e.salary, e.joining_date
        FROM employees e
        LEFT JOIN departments d ON d.id = e.department_id
        ORDER BY e.joining_date DESC
        LIMIT 10
        """
    )
    return [RecentEmployee(**r) for r in db.execute(sql).mappings().all()]
