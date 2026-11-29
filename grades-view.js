
// VISTA GENERAL Y VISTA POR ACTIVIDAD

let gradeViewMode = "general";
let selectedGradeActivity = "";

// CREAR CONTROLES

const gradeViewControls = document.createElement("div");

gradeViewControls.className = "grade-view-controls";

gradeViewControls.innerHTML = `
    <div class="grade-view-buttons">

        <button type="button"
            id="general-grade-view"
            class="grade-view-button active"
            aria-pressed="true">
            Vista general
        </button>

        <button type="button"
            id="specific-grade-view"
            class="grade-view-button"
            aria-pressed="false">
            Por actividad
        </button>

    </div>

    <div id="grade-activity-selector"
        class="grade-activity-selector" hidden>

        <label for="selected-grade-activity">
            Seleccionar actividad
        </label>

        <select id="selected-grade-activity"></select>

    </div>

    <div id="grade-activity-info"
        class="grade-activity-info" hidden>
    </div>
`;

document.getElementById("grades-search")
    .before(gradeViewControls);

// REFERENCIAS

const generalViewButton =
    document.getElementById("general-grade-view");

const specificViewButton =
    document.getElementById("specific-grade-view");

const activitySelector =
    document.getElementById("grade-activity-selector");

const activitySelect =
    document.getElementById("selected-grade-activity");

const activityInfo =
    document.getElementById("grade-activity-info");

// ACTIVIDADES DISPONIBLES

let gradeViewActivities = [];

// ACTUALIZAR SELECTOR

function updateGradeActivitySelector(activities) {

    gradeViewActivities = activities;

    activitySelect.replaceChildren();

    activities.forEach(activity => {

        const option = document.createElement("option");

        option.value = activity.id;
        option.textContent = activity.title;

        activitySelect.appendChild(option);

    });

    const exists = activities.some(activity =>
        activity.id === selectedGradeActivity
    );

    if (!exists) {

        selectedGradeActivity =
            activities.length > 0
                ? activities[0].id
                : "";

    }

    activitySelect.value = selectedGradeActivity;

    specificViewButton.disabled =
        activities.length === 0;

    if (activities.length === 0) {

        gradeViewMode = "general";

    }

}

// CAMBIAR VISUALIZACIÓN

function applyGradeView() {

    const specific = gradeViewMode === "specific";

    const selectedIndex = gradeViewActivities.findIndex(
        activity => activity.id === selectedGradeActivity
    );

    const useSpecific = specific && selectedIndex >= 0;

    generalViewButton.classList.toggle(
        "active", !useSpecific
    );

    specificViewButton.classList.toggle(
        "active", useSpecific
    );

    generalViewButton.setAttribute(
        "aria-pressed", String(!useSpecific)
    );

    specificViewButton.setAttribute(
        "aria-pressed", String(useSpecific)
    );

    activitySelector.hidden = !useSpecific;

    activityInfo.hidden = !useSpecific;

    document.getElementById("grades-panel")
        .classList.toggle(
            "specific-grade-view",
            useSpecific
        );

    const rows = document.querySelectorAll(
        "#grades-head tr, #grades-list tr"
    );

    rows.forEach(row => {

        Array.from(row.cells).forEach((cell, index) => {

            // CONSERVAR NÚMERO Y NOMBRE

            if (index < 2) {

                cell.hidden = false;

                return;

            }

            // MOSTRAR TODAS LAS COLUMNAS

            if (!useSpecific) {

                cell.hidden = false;

                return;

            }

            // MOSTRAR SOLO LA ACTIVIDAD SELECCIONADA

            cell.hidden = index !== selectedIndex + 2;

        });

    });

    updateGradeActivityInfo();

}

// INFORMACIÓN DE LA ACTIVIDAD

function updateGradeActivityInfo() {

    if (gradeViewMode !== "specific") return;

    const index = gradeViewActivities.findIndex(
        activity => activity.id === selectedGradeActivity
    );

    if (index < 0) return;

    const activity = gradeViewActivities[index];

    const rows = Array.from(
        document.querySelectorAll("#grades-list tr")
    );

    let evaluated = 0;

    rows.forEach(row => {

        const cell = row.cells[index + 2];

        if (!cell) return;

        const input = cell.querySelector(".score-input");

        if (
            input &&
            input.value !== "" &&
            input.checkValidity()
        ) {

            evaluated++;

        }

    });

    activityInfo.replaceChildren();

    const information = [

        ["Puntaje mínimo", activity.min_points + " pts."],

        ["Puntaje máximo", activity.max_points + " pts."],

        ["Evaluados", evaluated + " / " + rows.length],

        ["Por evaluar", rows.length - evaluated]

    ];

    information.forEach(item => {

        const card = document.createElement("div");

        card.className = "activity-view-card";

        const label = document.createElement("span");

        label.textContent = item[0];

        const value = document.createElement("strong");

        value.textContent = item[1];

        card.append(label, value);

        activityInfo.appendChild(card);

    });

}

// BOTÓN VISTA GENERAL

generalViewButton.addEventListener("click", () => {

    gradeViewMode = "general";

    applyGradeView();

});

// BOTÓN POR ACTIVIDAD

specificViewButton.addEventListener("click", () => {

    if (gradeViewActivities.length === 0) return;

    gradeViewMode = "specific";

    applyGradeView();

});

// SELECCIONAR ACTIVIDAD

activitySelect.addEventListener("change", () => {

    selectedGradeActivity = activitySelect.value;

    applyGradeView();

});

// ACTUALIZAR CONTADOR AL INGRESAR PUNTAJES

document.getElementById("grades-list")
    .addEventListener("input", event => {

        if (event.target.matches(".score-input")) {

            updateGradeActivityInfo();

        }

    });

// CONSERVAR EL FUNCIONAMIENTO ORIGINAL

const originalRenderGradesForView = renderGrades;

renderGrades = function (activities, scores) {

    originalRenderGradesForView(activities, scores);

    updateGradeActivitySelector(activities);

    applyGradeView();

};
