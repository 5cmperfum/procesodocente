
// NAVEGACIÓN POR TECLADO EN CALIFICACIONES

document.addEventListener("keydown", event => {

    const input = event.target;

    if (
        !(input instanceof HTMLInputElement) ||
        !input.matches("#grades-list .score-input") ||
        input.disabled ||
        event.isComposing ||
        event.ctrlKey ||
        event.altKey ||
        event.metaKey
    ) return;

    const allowedKeys = [
        "Enter",
        "Tab",
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "ArrowRight"
    ];

    if (!allowedKeys.includes(event.key)) return;

    // OBTENER LAS FILAS VISIBLES

    const rows = Array.from(
        document.querySelectorAll("#grades-list tr")
    ).filter(row => !row.hidden);

    const currentRow = input.closest("tr");

    const rowIndex = rows.indexOf(currentRow);

    if (rowIndex === -1) return;

    const currentInputs = Array.from(
        currentRow.querySelectorAll(".score-input")
    );

    const columnIndex = currentInputs.indexOf(input);

    if (columnIndex === -1) return;

    let nextRow = rowIndex;
    let nextColumn = columnIndex;

    // DETERMINAR DIRECCIÓN

    switch (event.key) {

        case "Enter":
            nextRow += event.shiftKey ? -1 : 1;
            break;

        case "ArrowDown":
            nextRow++;
            break;

        case "ArrowUp":
            nextRow--;
            break;

        case "ArrowRight":
            nextColumn++;
            break;

        case "ArrowLeft":
            nextColumn--;
            break;

        case "Tab":

            nextColumn += event.shiftKey ? -1 : 1;

            if (nextColumn >= currentInputs.length) {

                nextRow++;
                nextColumn = 0;

            } else if (nextColumn < 0) {

                nextRow--;

                if (nextRow >= 0) {

                    nextColumn = rows[nextRow]
                        .querySelectorAll(".score-input")
                        .length - 1;

                }

            }

            break;

    }

    // COMPROBAR LOS LÍMITES

    if (nextRow < 0 || nextRow >= rows.length) {

        if (event.key !== "Tab") {
            event.preventDefault();
        }

        return;

    }

    const nextInputs = rows[nextRow]
        .querySelectorAll(".score-input");

    if (
        nextColumn < 0 ||
        nextColumn >= nextInputs.length
    ) {

        if (event.key !== "Tab") {
            event.preventDefault();
        }

        return;

    }

    const nextInput = nextInputs[nextColumn];

    if (nextInput.disabled) return;

    event.preventDefault();

    // SELECCIONAR LA SIGUIENTE CASILLA

    nextInput.focus({
        preventScroll: true
    });

    nextInput.select();

    nextInput.scrollIntoView({

        behavior: "auto",

        block: "nearest",

        inline: "nearest"

    });

});
