import frappe
from frappe import _
from frappe.utils import flt  # Utilisation sécurisée du core Frappe

@frappe.whitelist()
def get_gantt_data(project=None, from_date=None, to_date=None):
    """
    Retourne les tâches ERPNext structurées pour le Gantt groupé.
    """
    filters = {"status": ["!=", "Cancelled"]}

    if project:
        filters["project"] = project

    if from_date:
        filters["exp_end_date"] = [">=", from_date]

    if to_date:
        filters["exp_start_date"] = ["<=", to_date]

    tasks = frappe.get_all(
        "Task",
        filters=filters,
        fields=[
            "name",
            "subject",
            "project",
            "exp_start_date",
            "exp_end_date",
            "status",
            "progress",
            "parent_task",
            "depends_on_tasks",
            "priority",
            "color",
            "_assign",
        ],
        order_by="project asc, exp_start_date asc",
    )

    project_names = list({t["project"] for t in tasks if t["project"]})
    projects = {}
    if project_names:
        proj_list = frappe.get_all(
            "Project",
            filters={"name": ["in", project_names]},
            fields=["name", "project_name", "expected_start_date", "expected_end_date", "status", "percent_complete"],
        )
        projects = {p["name"]: p for p in proj_list}

    for task in tasks:
        deps = []
        if task.get("depends_on_tasks"):
            raw = task["depends_on_tasks"]
            deps = [d.strip() for d in raw.replace(",", "\n").split("\n") if d.strip()]
        task["dependencies"] = deps
        task["_assign_list"] = frappe.parse_json(task.get("_assign") or "[]")

    return {
        "tasks": tasks,
        "projects": projects,
    }

@frappe.whitelist()
def update_task_dates(task_name, start_date, end_date):
    """Mise à jour des dates depuis le drag & drop."""
    frappe.set_value("Task", task_name, {
        "exp_start_date": start_date,
        "exp_end_date": end_date,
    })
    # Pas besoin de db.commit() explicite lors d'un appel API whitelisted, 
    # Frappe gère le commit à la fin du cycle de requête si pas d'exception.
    return {"status": "ok"}

@frappe.whitelist()
def update_task_progress(task_name, progress):
    """Mise à jour de l'avancement."""
    frappe.set_value("Task", task_name, "progress", flt(progress))
    return {"status": "ok"}
