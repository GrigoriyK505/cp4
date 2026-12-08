let n = 7;
let edges = [];

// Фіксовані координати для 7 вершин Варіант 22
const defaultCoords = {
    1: {x: 190, y: 40},
    2: {x: 80,  y: 160},
    3: {x: 300, y: 160},
    4: {x: 40,  y: 270},
    5: {x: 120, y: 270},
    6: {x: 260, y: 270},
    7: {x: 340, y: 270}
};

let coords = {};
let steps = [];
let currentStep = 0;

//Вхідні дані
function initGraph() {
    const startNode = parseInt(document.getElementById("startNode").value);
    const algo = document.getElementById("algoType").value;
    const rawText = document.getElementById("edgesInput").value.trim();
    const lines = rawText.split("\n").map(line => line.trim()).filter(line => line !== "");

    const firstLine = lines[0].split(/\s+/);
    n = parseInt(firstLine[0]);
    const m = parseInt(firstLine[1]);
     if (isNaN(startNode) || startNode < 1 || startNode > n) {
        alert("Будь ласка, введіть дійсну початкову вершину від 1 до " + n);
        return;
    }
    edges = [];
    for (let j = 1; j <= m && j < lines.length; j++) 
    {
        const parts = lines[j].split(/\s+/);
        edges.push([parseInt(parts[0]), parseInt(parts[1])]);
    }

    coords = {};
    for (let i = 1; i <= n; i++) 
    {
        coords[i] = defaultCoords[i];
    }

    currentStep = 0;
    createSteps(startNode, algo);
    render();
}

//Алгоритм
function createSteps(startNode, algo) {
    steps = [];
    let S = Array.from({ length: n }, () => Array(n).fill(0));
    let I = Array.from({ length: n }, () => Array(edges.length).fill(0));


    steps.push({
        text: "Початок: створено нульові матриці суміжності S та інцидентності I.",
        S: copyMatrix(S), I: copyMatrix(I),
        activeEdge: -1, activeRow: -1
    });

    //Матриці
    for (let j = 0; j < edges.length; j++) {
        let u = edges[j][0] - 1;
        let v = edges[j][1] - 1;
            S[u][v] = 1;
            S[v][u] = 1;
            if (u === v) I[u][j] = 2;
            else {
                I[u][j] = 1;
                I[v][j] = 1;
            }

        const arrowSymbol = "—";
        steps.push({
            text: `Ребро e${j + 1} (${u + 1} ${arrowSymbol} ${v + 1}): заповнюємо матрицю суміжності S та стовпець e${j + 1} матриці I. (Матриця інцидентності: якщо ребро інцидентне вершині 1, петля - 2; Матриця суміжності: 1 якщо є ребро, 0 якщо немає)`,
            S: copyMatrix(S), I: copyMatrix(I),
            activeEdge: j, activeRow: -1
        });
    }


    if(algo === "bfs")
    {
        let start = startNode - 1;
        let visited = Array(n).fill(0);
        let counter = 1;
        let order = [start + 1];
        let treeEdges = [];
        let q = [start];
        visited[start] = counter;
        steps.push({
            text: "Починаємо обхід в ширину з вершини " + (start + 1) + ". Відмічаємо її як відвідану та додаємо до черги.",
            S: copyMatrix(S), I: copyMatrix(I),
            activeEdge: -1, activeRow: -1,
            structureState: "Черга: [" + q.map(x => x + 1).join(", ") + "]",
            traversalResult: "Порядок обходу: [" + order.join(" → ") + "]",
            visited: [...visited], treeEdges: [...treeEdges], currentNode: start + 1
        });

        while(q.length > 0)
        {
            let x = q[0];
            for(let y = 0; y < n; y++)
            {
                if(S[x][y] === 1 && visited[y] === 0)
                {
                    counter++;
                    visited[y] = counter;
                    order.push(y + 1);
                    treeEdges.push([x + 1, y + 1]);
                    q.push(y);

                    steps.push({
                    text: `З вершини ${x + 1} перейшли до вершини ${y + 1} і додаємо її до черги.`,
                    S: copyMatrix(S), I: copyMatrix(I),
                    activeEdge: -1, activeRow: -1,
                    structureState: "Черга: [" + q.map(x => x + 1).join(", ") + "]",
                    traversalResult: "Порядок обходу: [" + order.join(" → ") + "]",
                    visited: [...visited], treeEdges: [...treeEdges], currentNode: y + 1
                });
                }
            }
            q.shift();
            steps.push({
                text: `Видаляємо вершину ${x + 1} з черги.`,
                S: copyMatrix(S), I: copyMatrix(I),
                activeEdge: -1, activeRow: -1,
                structureState: "Черга: [" + q.map(x => x + 1).join(", ") + "]",
                traversalResult: "Порядок обходу: [" + order.join(" → ") + "]",
                visited: [...visited], treeEdges: [...treeEdges], currentNode: x + 1
            });
        }
    }


    else if(algo === "dfs")
    {
        let start = startNode - 1;
        let visited = Array(n).fill(0);
        let counter = 1;
        let stack = [start];
        let order = [start + 1];
        let treeEdges = [];
        visited[start] = counter;
        steps.push({
            text: "Починаємо обхід в глибину з вершини " + (start + 1) + ". Відмічаємо її як відвідану та додаємо до стеку.",
            S: copyMatrix(S), I: copyMatrix(I),
            activeEdge: -1, activeRow: -1,
            structureState: "Стек: [" + stack.map(x => x + 1).join(", ") + "]",
            traversalResult: "Порядок обходу: [" + order.join(" → ") + "]",
            visited: [...visited], treeEdges: [...treeEdges], currentNode: start + 1
        });

        while(stack.length > 0)
        {
            let x = stack[stack.length - 1];
            let foundNext = false;
            for(let y = 0; y < n; y++)
            {
                if(S[x][y] === 1 && visited[y] === 0)
                {
                    counter++;
                    visited[y] = counter;
                    order.push(y + 1);
                    foundNext = true;
                    treeEdges.push([x + 1, y + 1]);
                    stack.push(y);
                    steps.push({
                    text: `З верхівки стеку (${x + 1}) переходимо в суміжну невідвідану вершину ${y + 1}, додаємо її в стек.`,
                    S: copyMatrix(S), I: copyMatrix(I),
                    activeEdge: -1, activeRow: -1,
                    structureState: "Стек: [" + stack.map(x => x + 1).join(", ") + "]",
                    traversalResult: "Порядок обходу: [" + order.join(" → ") + "]",
                    visited: [...visited], treeEdges: [...treeEdges], currentNode: y + 1
                });
                break;
                }
            }
            
            if(!foundNext) {
                stack.pop();
                steps.push({
                    text: `У вершини ${x + 1} більше немає невідвіданих сусідів. Видаляємо її зі стеку (повертаємось назад).`,
                    S: copyMatrix(S), I: copyMatrix(I),
                    activeEdge: -1, activeRow: -1,
                    structureState: "Стек: [" + stack.map(x => x + 1).join(", ") + "]",
                    traversalResult: "Порядок обходу: [" + order.join(" → ") + "]",
                    visited: [...visited], treeEdges: [...treeEdges], currentNode: x + 1
                });
            }
        }
    }
    steps.push({
        text: "Обхід завершено.",
        S: copyMatrix(S), I: copyMatrix(I),
        activeEdge: -1, activeRow: -1,
        structureState: "",
        traversalResult: "Порядок обходу: " + (steps[steps.length - 1].traversalResult ? steps[steps.length - 1].traversalResult.split(": ")[1] : "") + "",
        visited: [...(steps[steps.length - 1].visited || [])], treeEdges: [...(steps[steps.length - 1].treeEdges || [])], currentNode: -1
    });
}


function copyMatrix(matrix) {
    return matrix.map(row => [...row]);
}

//Кроки
function render() {
    let state = steps[currentStep];
    document.getElementById("description").innerText = state.text;
    document.getElementById("stepInfo").innerText = `Крок ${currentStep} з ${steps.length - 1}`;

    let linesHtml = "";
    edges.forEach((edge, j) => {
        let p1 = coords[edge[0]];
        let p2 = coords[edge[1]];
        if (!p1 || !p2) return;

        let inTree = state.treeEdges && state.treeEdges.some(e => (e[0] === edge[0] && e[1] === edge[1]) || (e[0] === edge[1] && e[1] === edge[0]));
        let isActive = state.activeEdge === j;
        let color = isActive ? "red" : (inTree ? "#16a34a" : "#000");
        let width = isActive ? "3" : (inTree ? "3" : "1");

        linesHtml += `<line x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="${color}" stroke-width="${width}" />`;
    });
    document.getElementById("lines").innerHTML = linesHtml;

    let circlesHtml = "";
    for (let i = 1; i <= n; i++) {
        let p = coords[i];
        if(!p) continue;
        let visitOrder = state.visited ? state.visited[i - 1] : 0;
        let fillColor = "#2563eb";
        if (state.currentNode === i) fillColor = "#facc15";
        else if (visitOrder > 0) fillColor = "#16a34a";
        
        circlesHtml += `<circle cx="${p.x}" cy="${p.y}" r="16" fill="${fillColor}" />`;
        circlesHtml += `<text x="${p.x}" y="${p.y + 5}" text-anchor="middle" fill="white" font-weight="bold">${i}</text>`;
        if(visitOrder > 0){
            circlesHtml += `<text x="${p.x + 20}" y="${p.y - 10}" font-size="12" fill="black" font-weight="bold">[${visitOrder}]</text>`;
        }
    }
    document.getElementById("circles").innerHTML = circlesHtml;

    document.getElementById("matrixS").innerHTML = buildTableHtml(state.S, n, -1, -1);
    document.getElementById("matrixI").innerHTML = buildTableHtml(state.I, edges.length, state.activeRow, state.activeEdge);
    document.getElementById("structureState").innerText = state.structureState || "";
    document.getElementById("traversalResult").innerText = state.traversalResult || "";


}

function buildTableHtml(matrix, cols, activeRow, activeCol) {
    let html = "<tr><th></th>";
    for (let j = 0; j < cols; j++) html += `<th>${j + 1}</th>`;
    html += "</tr>";

    for (let i = 0; i < n; i++) {
        html += `<tr><th>${i + 1}</th>`;
        for (let j = 0; j < cols; j++) {
            let val = matrix[i][j];
            let cssClass = "";
            if (i === activeRow || j === activeCol) cssClass = "active";
            else if (val !== 0) cssClass = "filled";

            html += `<td class="${cssClass}">${val}</td>`;
        }
        html += "</tr>";
    }
    return html;
}

//Кнопки
function nextStep() { if (currentStep < steps.length - 1) { currentStep++; render(); } }
function prevStep() { if (currentStep > 0) { currentStep--; render(); } }
function reset() { currentStep = 0; render(); }

initGraph();