
// NAVEGACIÓN POR TECLADO EN CALIFICACIONES

function getVisibleScoreInputs(row) {

    return Array.from(
        row.querySelectorAll(".score-input")
    ).filter(input =>

        !input.closest("td").hidden &&
        !input.disabled

    );

}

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

    const rows = Array.from(
        document.querySelectorAll("#grades-list tr")
    ).filter(row => !row.hidden);

    const currentRow = input.closest("tr");

    const rowIndex = rows.indexOf(currentRow);

    if (rowIndex === -1) return;

    const currentInputs =
        getVisibleScoreInputs(currentRow);

    const columnIndex = currentInputs.indexOf(input);

    if (columnIndex === -1) return;

    let nextRow = rowIndex;

    let nextColumn = columnIndex;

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

                    nextColumn =
                        getVisibleScoreInputs(
                            rows[nextRow]
                        ).length - 1;

                }

            }

            break;

    }

    if (nextRow < 0 || nextRow >= rows.length) {

        if (event.key !== "Tab") {

            event.preventDefault();

        }

        return;

    }

    const nextInputs =
        getVisibleScoreInputs(rows[nextRow]);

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

    event.preventDefault();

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
