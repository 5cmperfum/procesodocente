
// ADMINISTRACIÓN DE CALIFICACIONES

let savingGrades = false;
let gradeChanges = new Map();
let savedRequirement = 60;
let requirementReady = false;
let requirementRequest = 0;

// CONTROLES SUPERIORES

const gradesControls = document.createElement("div");

gradesControls.className = "grades-controls";

gradesControls.innerHTML = `
    <div class="grade-requirement">
        <label for="final-requirement">
            Exigencia del trimestre (%)
        </label>

        <input type="number"
            id="final-requirement"
            min="0.01"
            max="99.99"
            step="0.01"
            value="60"
            disabled>
    </div>

    <button id="save-grades"
        class="primary-button"
        disabled>
        Guardar cambios
    </button>
`;

document.querySelector(
    "#grades-panel .panel-header"
).appendChild(gradesControls);

// RESUMEN DEL TRIMESTRE

const gradesSummary = document.createElement("div");

gradesSummary.className = "grades-summary";

gradesSummary.innerHTML = `
    <div class="grade-summary-card">
        <span>Estudiantes</span>
        <strong id="grades-student-count">0</strong>
    </div>

    <div class="grade-summary-card">
        <span>Actividades</span>
        <strong id="grades-activity-count">0</strong>
    </div>

    <div class="grade-summary-card">
        <span>Puntaje máximo</span>
        <strong id="grades-max-points">0 pts.</strong>
    </div>
`;

document.querySelector(
    "#grades-panel .panel-header"
).after(gradesSummary);

// BUSCADOR

const gradesSearch = document.createElement("input");

gradesSearch.type = "search";
gradesSearch.id = "grades-search";
gradesSearch.className = "grades-search";
gradesSearch.placeholder = "Buscar estudiante...";
gradesSearch.setAttribute("aria-label", "Buscar estudiante");

gradesSummary.after(gradesSearch);

// MENSAJE DE GUARDADO

const gradeNotice = document.createElement("p");

gradeNotice.id = "grade-notice";
gradeNotice.className = "grade-notice";
gradeNotice.setAttribute("role", "status");

gradesSearch.after(gradeNotice);

// CALCULAR NOTA CHILENA

function calculateGrade(points, min, max, requirement) {

    if (max <= min) return null;

    const percentage = Math.max(
        0,
        Math.min(1, (points - min) / (max - min))
    );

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

function formatGrade(grade) {

    return grade.toFixed(1).replace(".", ",");

}

function gradeKey(studentId, activityId) {

    return studentId + ":" + activityId;

}

// EXIGENCIA DEL TRIMESTRE

function requirementChanged() {

    return $("final-requirement").value === "" ||
        Number($("final-requirement").value) !== savedRequirement;

}

function hasGradeChanges() {

    return gradeChanges.size > 0 ||
        (requirementReady && requirementChanged());

}

function updateSaveButton() {

    $("save-grades").disabled =
        savingGrades ||
        !requirementReady ||
        !hasGradeChanges();

    $("grade-notice").textContent =
        hasGradeChanges()
            ? "Tienes cambios sin guardar."
            : "";

}

async function loadGradeRequirement() {

    const request = ++requirementRequest;

    const trimester = currentTrimester;

    const column = "requirement_t" + trimester;

    requirementReady = false;

    $("final-requirement").disabled = true;
    $("save-grades").disabled = true;

    try {

        const { data, error } = await supabaseClient
            .from("courses")
            .select(column)
            .eq("id", courseId)
            .single();

        if (
            request !== requirementRequest ||
            trimester !== currentTrimester
        ) return;

        if (error) throw error;

        savedRequirement = Number(data[column]);

        if (
            !Number.isFinite(savedRequirement) ||
            savedRequirement <= 0 ||
            savedRequirement >= 100
        ) {

            throw new Error("Exigencia inválida");

        }

        $("final-requirement").value = savedRequirement;

        requirementReady = true;

        $("final-requirement").disabled = false;

        updateAllGrades();

        updateSaveButton();

    } catch (error) {

        if (request !== requirementRequest) return;

        console.error(error);

        $("grade-notice").textContent =
            "No se pudo cargar la exigencia del trimestre. Recarga la página.";

    }

}

// ACTUALIZAR TODAS LAS NOTAS

function updateAllGrades() {

    $("grades-list")
        .querySelectorAll("tr")
        .forEach(row => {

            if (row.updateGrade) {

                row.updateGrade();

            }

        });

}

// MOSTRAR TABLA

renderGrades = function (activities, scores) {

    $("grades-head").replaceChildren();
    $("grades-list").replaceChildren();

    const totalMax = activities.reduce(
        (sum, activity) =>
            sum + Number(activity.max_points),
        0
    );

    const totalMin = activities.reduce(
        (sum, activity) =>
            sum + Number(activity.min_points),
        0
    );

    $("grades-student-count").textContent =
        students.length;

    $("grades-activity-count").textContent =
        activities.length;

    $("grades-max-points").textContent =
        Number(totalMax.toFixed(2)) + " pts.";

    loadGradeRequirement();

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
        "Ingresa los puntajes y guarda los cambios. " +
        "El asterisco (*) indica una nota provisional.";

    const header = element("tr");

    header.append(

        element("th", "N°", "grade-number"),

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

        row.dataset.studentName = student.full_name;

        row.dataset.studentNumber = student.list_number;

        row.append(

            element(
                "td",
                student.list_number,
                "grade-number"
            ),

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

            const wrapper = element(
                "div",
                undefined,
                "score-cell"
            );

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

            status.value = existing?.status || "pending";

            wrapper.dataset.status = status.value;

            function registerChange() {

                const value = input.value.trim();

                const points = value === ""
                    ? null
                    : Number(value);

                wrapper.dataset.status = status.value;

                if (
                    status.value === "completed" &&
                    (
                        points === null ||
                        !Number.isFinite(points) ||
                        points < Number(activity.min_points) ||
                        points > Number(activity.max_points) ||
                        !input.checkValidity()
                    )
                ) {

                    input.classList.add("invalid-score");

                    gradeChanges.set(key, {
                        invalid: true
                    });

                    updateSaveButton();
                    updateRow();

                    return;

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

            wrapper.append(input, status);

            cell.appendChild(wrapper);

            row.appendChild(cell);

        });

        const totalCell = element(
            "td", "—", "grade-total"
        );

        const gradeCell = element(
            "td", "—", "final-grade"
        );

        row.append(totalCell, gradeCell);

        // CALCULAR PUNTAJE ACUMULADO

        function updateRow() {

            let total = 0;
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

                completed++;

            });

            gradeCell.replaceChildren();

            totalCell.textContent =
                Number(total.toFixed(2)) +
                " / " +
                Number(totalMax.toFixed(2));

            if (invalid) {

                totalCell.textContent = "—";
                gradeCell.textContent = "—";

                return;

            }

            if (completed === 0) {

                gradeCell.textContent = "—";

                return;

            }

            const requirement = Number(
                $("final-requirement").value
            );

            if (
                !requirementReady ||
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

            const gradeBadge = element(
                "span",
                formatGrade(rounded),
                "grade-value"
            );

            gradeBadge.classList.add(

                rounded >= 4
                    ? "grade-approved"
                    : "grade-failed"

            );

            if (completed < activities.length) {

                gradeBadge.textContent += " *";

            }

            gradeBadge.title =
                completed + " de " +
                activities.length +
                " actividades evaluadas";

            gradeCell.appendChild(gradeBadge);

        }

        row.updateGrade = updateRow;

        updateRow();

        $("grades-list").appendChild(row);

    });

    filterGradeStudents();

};

// BUSCAR ESTUDIANTES

function normalizeGradeSearch(value) {

    return String(value)
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();

}

function filterGradeStudents() {

    const search = normalizeGradeSearch(
        gradesSearch.value
    );

    $("grades-list")
        .querySelectorAll("tr")
        .forEach(row => {

            const name = normalizeGradeSearch(
                row.dataset.studentName || ""
            );

            row.hidden =
                !name.includes(search) &&
                row.dataset.studentNumber !== search;

        });

}

gradesSearch.addEventListener(
    "input",
    filterGradeStudents
);

// CAMBIAR EXIGENCIA

$("final-requirement").addEventListener("input", () => {

    updateAllGrades();

    updateSaveButton();

});

// GUARDAR CAMBIOS

$("save-grades").addEventListener("click", async () => {

    if (
        savingGrades ||
        !requirementReady ||
        !hasGradeChanges()
    ) return;

    const records = Array.from(gradeChanges.values());

    const requirement = Number(
        $("final-requirement").value
    );

    if (
        !Number.isFinite(requirement) ||
        requirement <= 0 ||
        requirement >= 100 ||
        !$("final-requirement").checkValidity()
    ) {

        $("grade-notice").textContent =
            "Ingresa una exigencia válida entre 0 y 100.";

        return;

    }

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

        // GUARDAR PUNTAJES

        if (records.length > 0) {

            const { error } = await supabaseClient
                .from("scores")
                .upsert(records, {

                    onConflict: "student_id,activity_id"

                });

            if (error) throw error;

            gradeChanges.clear();

        }

        // GUARDAR EXIGENCIA

        if (requirementChanged()) {

            const column =
                "requirement_t" + currentTrimester;

            const { error } = await supabaseClient
                .from("courses")
                .update({

                    [column]: requirement

                })
                .eq("id", courseId)
                .select("id")
                .single();

            if (error) throw error;

            savedRequirement = requirement;

        }

        $("grade-notice").textContent =
            "Cambios guardados correctamente.";

    } catch (error) {

        console.error(error);

        $("grade-notice").textContent =
            "No se pudieron guardar todos los cambios. " +
            "Vuelve a intentarlo.";

    } finally {

        savingGrades = false;

        controls.forEach(control => {

            control.disabled = false;

        });

        $("save-grades").disabled =
            !hasGradeChanges();

        $("save-grades").textContent =
            "Guardar cambios";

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

            if (hasGradeChanges()) {

                const confirmed = window.confirm(

                    "Tienes cambios sin guardar.\n\n" +
                    "¿Deseas descartarlos y cambiar de trimestre?"

                );

                if (!confirmed) {

                    event.stopImmediatePropagation();

                    return;

                }

                gradeChanges.clear();

                $("final-requirement").value =
                    savedRequirement;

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
                button.dataset.tab !== "grades" &&
                hasGradeChanges()
            ) {

                alert(
                    "Guarda los cambios antes de cambiar de pestaña."
                );

                event.stopImmediatePropagation();

            }

        }, true);

    });

// ADVERTENCIA AL CERRAR O RECARGAR

window.addEventListener("beforeunload", event => {

    if (hasGradeChanges() || savingGrades) {

        event.preventDefault();

        event.returnValue = "";

    }

});
