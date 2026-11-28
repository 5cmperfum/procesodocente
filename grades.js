
// ADMINISTRACIÓN DE CALIFICACIONES

let savingGrades = false;
let gradeChanges = new Map();

// CONTROLES DEL PANEL

const gradesControls = document.createElement("div");

gradesControls.className = "grades-controls";

gradesControls.innerHTML = `
    <div class="grade-requirement">
        <label for="final-requirement">
            Exigencia de la nota acumulada (%)
        </label>

        <input type="number"
            id="final-requirement"
            min="1"
            max="99"
            step="1"
            value="60">
    </div>

    <button id="save-grades"
        class="primary-button"
        disabled>
        Guardar puntajes
    </button>
`;

document.querySelector(
    "#grades-panel .panel-header"
).appendChild(gradesControls);

const gradeNotice = document.createElement("p");

gradeNotice.id = "grade-notice";
gradeNotice.className = "grade-notice";
gradeNotice.setAttribute("role", "status");

document.getElementById("grades-panel")
    .appendChild(gradeNotice);

// CALCULAR NOTA CHILENA

function calculateGrade(points, min, max, requirement) {

    if (max <= min) return null;

    const percentage =
        (points - min) / (max - min);

    const limit = requirement / 100;

    let grade;

    if (percentage <= limit) {

        grade = 1 + (percentage / limit) * 3;

    } else {

        grade = 4 +
            ((percentage - limit) / (1 - limit)) * 3;

    }

    return Math.min(7, Math.max(1, grade));

}

// FORMATEAR NOTA

function formatGrade(grade) {

    return grade.toFixed(1).replace(".", ",");

}

// IDENTIFICADOR DEL PUNTAJE

function gradeKey(studentId, activityId) {

    return studentId + ":" + activityId;

}

// CONTROLAR CAMBIOS PENDIENTES

function updateSaveButton() {

    $("save-grades").disabled =
        savingGrades || gradeChanges.size === 0;

    $("grade-notice").textContent =
        gradeChanges.size > 0
            ? gradeChanges.size + " cambios sin guardar."
            : "";

}

// MOSTRAR TABLA DE CALIFICACIONES

renderGrades = function (activities, scores) {

    $("grades-head").replaceChildren();
    $("grades-list").replaceChildren();

    updateSaveButton();

    if (activities.length === 0) {

        $("grades-message").textContent =
            "Este trimestre todavía no tiene actividades.";

        return;

    }

    if (students.length === 0) {

        $("grades-message").textContent =
            "Primero debes agregar estudiantes.";

        return;

    }

    $("grades-message").textContent =
        "Ingresa los puntajes y presiona Guardar puntajes. " +
        "Deja vacías las evaluaciones pendientes.";

    const header = element("tr");

    header.append(

        element("th", "N°"),

        element("th", "Estudiante", "grade-student-name")

    );

    activities.forEach(activity => {

        const th = element("th");

        th.append(

            element("strong", activity.title),

            element(
                "small",
                activity.min_points + " – " +
                activity.max_points + " pts.",
                "grade-column-range"
            )

        );

        header.appendChild(th);

    });

    header.append(

        element("th", "Total"),

        element("th", "Nota acumulada")

    );

    $("grades-head").appendChild(header);

    const scoreMap = new Map();

    scores.forEach(score => {

        scoreMap.set(

            gradeKey(score.student_id, score.activity_id),

            score

        );

    });

    students.forEach(student => {

        const row = element("tr");

        row.append(

            element("td", student.list_number),

            element(
                "td",
                student.full_name,
                "grade-student-name"
            )

        );

        const inputs = [];

        activities.forEach(activity => {

            const key = gradeKey(
                student.id,
                activity.id
            );

            const existing =
                gradeChanges.get(key) ||
                scoreMap.get(key);

            const cell = element("td");

            const input = document.createElement("input");

            input.type = "number";

            input.className = "score-input";

            input.min = activity.min_points;

            input.max = activity.max_points;

            input.step = "0.01";

            input.placeholder = "—";

            input.setAttribute(
                "aria-label",
                student.full_name + " - " + activity.title
            );

            if (
                existing &&
                existing.status === "completed" &&
                existing.points !== null
            ) {

                input.value = existing.points;

            }

            const status = document.createElement("select");

            status.className = "score-status";

            status.setAttribute(
                "aria-label",
                "Estado: " + student.full_name +
                " - " + activity.title
            );

            const options = [

                ["pending", "Pendiente"],

                ["completed", "Evaluado"],

                ["absent", "Ausente"],

                ["not_submitted", "No entregado"]

            ];

            options.forEach(option => {

                const item = document.createElement("option");

                item.value = option[0];

                item.textContent = option[1];

                status.appendChild(item);

            });

            status.value = existing
                ? existing.status
                : "pending";

            function registerChange() {

                const value = input.value.trim();

                const points = value === ""
                    ? null
                    : Number(value);

                if (status.value === "completed") {

                    if (
                        points === null ||
                        !Number.isFinite(points) ||
                        points < Number(activity.min_points) ||
                        points > Number(activity.max_points) ||
                        !input.checkValidity()
                    ) {

                        input.classList.add("invalid-score");

                        gradeChanges.set(key, {

                            invalid: true

                        });

                        updateSaveButton();

                        updateRow();

                        return;

                    }

                }

                input.classList.remove("invalid-score");

                gradeChanges.set(key, {

                    course_id: courseId,

                    student_id: student.id,

                    activity_id: activity.id,

                    points: status.value === "completed"
                        ? points
                        : null,

                    status: status.value

                });

                updateSaveButton();

                updateRow();

            }

            input.addEventListener("input", () => {

                status.value = input.value === ""
                    ? "pending"
                    : "completed";

                registerChange();

            });

            status.addEventListener("change", () => {

                if (status.value !== "completed") {

                    input.value = "";

                }

                registerChange();

            });

            inputs.push({

                input,

                status,

                activity

            });

            cell.append(input, status);

            row.appendChild(cell);

        });

        const totalCell = element(
            "td", "—", "grade-total"
        );

        const gradeCell = element(
            "td", "—", "final-grade"
        );

        row.append(totalCell, gradeCell);

        // ACTUALIZAR NOTA DE CADA ESTUDIANTE

        function updateRow() {

            let total = 0;

            let totalMin = 0;

            let totalMax = 0;

            let completed = 0;

            let invalid = false;

            inputs.forEach(item => {

                if (item.status.value !== "completed") {

                    return;

                }

                const value = item.input.value.trim();

                const points = Number(value);

                const min = Number(
                    item.activity.min_points
                );

                const max = Number(
                    item.activity.max_points
                );

                if (
                    value === "" ||
                    !Number.isFinite(points) ||
                    points < min ||
                    points > max ||
                    !item.input.checkValidity()
                ) {

                    invalid = true;

                    return;

                }

                total += points;

                totalMin += min;

                totalMax += max;

                completed++;

            });

            gradeCell.classList.remove(
                "grade-approved",
                "grade-failed"
            );

            if (invalid || completed === 0) {

                totalCell.textContent = "—";

                gradeCell.textContent = "—";

                return;

            }

            totalCell.textContent =
                Number(total.toFixed(2)) +
                " / " +
                Number(totalMax.toFixed(2));

            const requirement = Number(
                $("final-requirement").value
            );

            if (
                requirement <= 0 ||
                requirement >= 100 ||
                !Number.isFinite(requirement)
            ) {

                gradeCell.textContent = "—";

                return;

            }

            const grade = calculateGrade(
                total,
                totalMin,
                totalMax,
                requirement
            );

            if (grade === null) {

                gradeCell.textContent = "—";

                return;

            }

            const rounded = Number(grade.toFixed(1));

            gradeCell.textContent = formatGrade(rounded);

            gradeCell.classList.add(

                rounded >= 4
                    ? "grade-approved"
                    : "grade-failed"

            );

            gradeCell.title =
                completed + " de " +
                activities.length +
                " actividades evaluadas";

            if (completed < activities.length) {

                gradeCell.textContent += " *";

            }

        }

        row.updateGrade = updateRow;

        updateRow();

        $("grades-list").appendChild(row);

    });

    $("grades-message").textContent +=
        " El asterisco (*) indica una nota provisional.";

};

// CAMBIAR EXIGENCIA

$("final-requirement").addEventListener("input", () => {

    $("grades-list")
        .querySelectorAll("tr")
        .forEach(row => {

            if (row.updateGrade) {

                row.updateGrade();

            }

        });

});

// GUARDAR PUNTAJES EN SUPABASE

$("save-grades").addEventListener("click", async () => {

    if (savingGrades || gradeChanges.size === 0) return;

    const records = Array.from(gradeChanges.values());

    if (records.some(record => record.invalid)) {

        $("grade-notice").textContent =
            "Corrige los puntajes marcados en rojo.";

        return;

    }

    savingGrades = true;

    $("save-grades").disabled = true;

    $("save-grades").textContent = "Guardando...";

    const controls = document.querySelectorAll(

        "#grades-panel input, " +
        "#grades-panel select, " +
        ".trimester-button, " +
        ".tab-button"

    );

    controls.forEach(control => {

        control.disabled = true;

    });

    try {

        const { error } = await supabaseClient
            .from("scores")
            .upsert(records, {

                onConflict: "student_id,activity_id"

            });

        if (error) throw error;

        gradeChanges.clear();

        await loadTrimester();

        $("grade-notice").textContent =
            "Puntajes guardados correctamente.";

    } catch (error) {

        console.error(error);

        $("grade-notice").textContent =
            "No se pudieron guardar los puntajes. " +
            "Tus cambios siguen pendientes.";

    } finally {

        savingGrades = false;

        controls.forEach(control => {

            control.disabled = false;

        });

        $("save-grades").disabled =
            gradeChanges.size === 0;

        $("save-grades").textContent =
            "Guardar puntajes";

    }

});

// PROTEGER CAMBIOS AL CAMBIAR DE TRIMESTRE

document.querySelectorAll(".trimester-button")
    .forEach(button => {

        button.addEventListener("click", event => {

            if (savingGrades) {

                event.stopImmediatePropagation();

                return;

            }

            if (
                Number(button.dataset.trimester) ===
                currentTrimester
            ) return;

            if (gradeChanges.size > 0) {

                const confirmed = window.confirm(

                    "Tienes puntajes sin guardar.\n\n" +
                    "¿Deseas descartarlos y cambiar de trimestre?"

                );

                if (!confirmed) {

                    event.stopImmediatePropagation();

                    return;

                }

                gradeChanges.clear();

                updateSaveButton();

            }

        }, true);

    });

// PROTEGER CAMBIOS AL CAMBIAR DE PESTAÑA

document.querySelectorAll(".tab-button")
    .forEach(button => {

        button.addEventListener("click", event => {

            if (savingGrades) {

                event.stopImmediatePropagation();

                return;

            }

            if (
                currentTab === "grades" &&
                button.dataset.tab !== "grades" &&
                gradeChanges.size > 0
            ) {

                alert(
                    "Guarda los puntajes antes de cambiar de pestaña."
                );

                event.stopImmediatePropagation();

            }

        }, true);

    });

// ADVERTENCIA AL CERRAR O RECARGAR

window.addEventListener("beforeunload", event => {

    if (gradeChanges.size > 0 || savingGrades) {

        event.preventDefault();

        event.returnValue = "";

    }

});
