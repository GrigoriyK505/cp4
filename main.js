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

// Вхідні дані
function initGraph() {
    const startNode = parseInt(document.getElementById("startNode").value);
    const algo = document.getElementById("algoType").value;
    const rawText = document.getElementById("edgesInput").value.trim();
    const lines = rawText.split("\n").map(line => line.trim()).filter(line => line !== "");

    if (lines.length === 0) return;

    const firstLine = lines[0].split(/\s+/);
    n = parseInt(firstLine[0]);
    const m = parseInt(firstLine[1]);

    if (isNaN(startNode) || startNode < 1 || startNode > n) {
        alert("Будь ласка, введіть дійсну початкову вершину від 1 до " + n);
        return;
    }

    edges = [];
    for (let j = 1; j <= m && j < lines.length; j++) {
        const parts = lines[j].split(/\s+/);
        edges.push([parseInt(parts[0]), parseInt(parts[1])]);
    }

    // Якщо вершин більше 7 — розміщуємо їх по колу, щоб не ламалось малювання
    coords = {};
    for (let i = 1; i <= n; i++) {
        if (defaultCoords[i] && n <= 7) {
            coords[i] = defaultCoords[i];
        } else {
            const angle = (2 * Math.PI * (i - 1)) / n - Math.PI / 2;
            coords[i] = {
                x: Math.round(190 + 130 * Math.cos(angle)),
                y: Math.round(160 + 120 * Math.sin(angle))
            };
        }
    }

    currentStep = 0;
    createSteps(startNode, algo);
    render();
}

// Допоміжна функція: кількість досяжних вершин із startV (для перевірки перешийка у Флері)
function countReachable(matrix, startV) {
    let vis = Array(n).fill(false);
    let q = [startV];
    vis[startV] = true;
    let count = 1;

    while (q.length > 0) {
        let u = q.shift();
        for (let v = 0; v < n; v++) {
            if (matrix[u][v] === 1 && !vis[v]) {
                vis[v] = true;
                count++;
                q.push(v);
            }
        }
    }
    return count;
}

// Основний алгоритм створення кроків
function createSteps(startNode, algo) {
    steps = [];
    let S = Array.from({ length: n }, () => Array(n).fill(0));
    let I = Array.from({ length: n }, () => Array(edges.length).fill(0));

    steps.push({
        text: "Початок: створено нульові матриці суміжності S та інцидентності I.",
        S: copyMatrix(S), I: copyMatrix(I),
        activeEdge: -1, activeRow: -1
    });

    // 1. Побудова матриць S та I
    for (let j = 0; j < edges.length; j++) {
        let u = edges[j][0] - 1;
        let v = edges[j][1] - 1;
        S[u][v] = 1;
        S[v][u] = 1;
        if (u === v) {
            I[u][j] = 2;
        } else {
            I[u][j] = 1;
            I[v][j] = 1;
        }

        steps.push({
            text: `Ребро e${j + 1} (${u + 1} — ${v + 1}): заповнюємо матрицю суміжності S та стовпець e${j + 1} матриці I.`,
            S: copyMatrix(S), I: copyMatrix(I),
            activeEdge: j, activeRow: -1
        });
    }

    // Степені вершин
    let deg = Array(n).fill(0);
    let degText = [];
    for (let i = 0; i < n; i++) {
        deg[i] = I[i].reduce((sum, val) => sum + val, 0);
        degText.push(`v${i + 1}:${deg[i]}`);

        steps.push({
            text: `Рахуємо степінь вершини v${i + 1} за ${i + 1}-м рядком матриці інцидентності I: deg(v${i + 1}) = ${deg[i]}.`,
            S: copyMatrix(S), I: copyMatrix(I),
            activeEdge: -1, activeRow: i,
            existenceCheck: `Степені вершин: [${degText.join(", ")}]`
        });
    }
    
    if (algo === "euler") {
        let oddVertices = [];
        for (let i = 0; i < n; i++) {
            if (deg[i] % 2 !== 0) oddVertices.push(i);
        }

        let baseCheck = `Степені: [${degText.join(", ")}]. Непарних вершин: ${oddVertices.length}. `;
        let isCycle = false;

        if (oddVertices.length === 0) {
            isCycle = true;
            baseCheck += "Всі вершини парного степеня — існує ейлерів цикл.";
        } else if (oddVertices.length === 2) {
            isCycle = false;
            baseCheck += `Рівно 2 непарні вершини (v${oddVertices[0] + 1}, v${oddVertices[1] + 1}) — існує ейлерів маршрут.`;
        } else {
            baseCheck += "Ейлерів цикл і ейлерів маршрут не існують.";
            steps.push({
                text: "Перевірка завершена: граф не відповідає умовам існування ейлерового циклу або маршруту.",
                S: copyMatrix(S), I: copyMatrix(I),
                activeEdge: -1, activeRow: -1,
                existenceCheck: baseCheck,
                result: "Ейлерів цикл та маршрут відсутні."
            });
            return;
        }

        // Вибір стартової вершини
        let curr = startNode - 1;
        let startNote = "";
        if (!isCycle && !oddVertices.includes(curr)) {
            curr = oddVertices[0];
            startNote = ` (Обрана вершина ${startNode} парна, тому для маршруту автоматично починаємо з непарної вершини ${curr + 1}).`;
        } else if (deg[curr] === 0) { // Якщо обрана вершина із степенем 0, беремо першу доступну
            curr = deg.findIndex(d => d > 0);
        }

        steps.push({
            text: `Умова виконана! Починаємо алгоритм Флері з вершини ${curr + 1}.${startNote}`,
            S: copyMatrix(S), I: copyMatrix(I),
            activeEdge: -1, activeRow: -1,
            existenceCheck: baseCheck,
            currentNode: curr + 1,
            result: `Поточний шлях: ${curr + 1}`
        });

        let tempS = copyMatrix(S);
        let eulerPath = [curr + 1];
        let eulerEdges = [];

        while (eulerEdges.length < edges.length) {
            let neighbors = [];
            for (let u = 0; u < n; u++) {
                if (tempS[curr][u] === 1) neighbors.push(u);
            }

            if (neighbors.length === 0) break;

            let nextV = neighbors[0];
            let bridgeInfo = "єдине доступне ребро";

            if (neighbors.length > 1) {
                let foundNonBridge = false;
                for (let u of neighbors) {
                    let before = countReachable(tempS, curr);
                    tempS[curr][u] = 0;
                    tempS[u][curr] = 0;
                    let after = countReachable(tempS, curr);
                    tempS[curr][u] = 1;
                    tempS[u][curr] = 1;

                    if (before === after) {
                        nextV = u;
                        foundNonBridge = true;
                        bridgeInfo = "ребро не є перешийком";
                        break;
                    }
                }
                if (!foundNonBridge) {
                    bridgeInfo = "усі ребра є перешийками, беремо перше";
                }
            }

            // Викреслюємо ребро з графа
            tempS[curr][nextV] = 0;
            tempS[nextV][curr] = 0;

            eulerEdges.push([curr + 1, nextV + 1]);
            eulerPath.push(nextV + 1);
            let prevV = curr;
            curr = nextV;

            steps.push({
                text: `Крок Флері: з вершини ${prevV + 1} переходимо у ${curr + 1} (${bridgeInfo}) та викреслюємо ребро (${prevV + 1}—${curr + 1}).`,
                S: copyMatrix(S), I: copyMatrix(I),
                activeEdge: -1, activeRow: -1,
                existenceCheck: baseCheck,
                treeEdges: [...eulerEdges],
                currentNode: curr + 1,
                result: `${isCycle ? "Ейлерів цикл" : "Ейлерів маршрут"}: ${eulerPath.join(" → ")}`
            });
        }

        const label = isCycle ? "Знайдено ейлерів цикл" : "Знайдено ейлерів маршрут";
        const edgesStr = eulerEdges.map(e => `(${e[0]},${e[1]})`).join(" → ");
        steps.push({
            text: `Алгоритм Флері завершено. ${label}!`,
            S: copyMatrix(S), I: copyMatrix(I),
            activeEdge: -1, activeRow: -1,
            existenceCheck: baseCheck,
            treeEdges: [...eulerEdges],
            currentNode: -1,
            result: `${label}:\nВершини: ${eulerPath.join(" → ")}\nРебра: ${edgesStr}`
        });
    }

    else if (algo === "hamilton") {
        // Перевірка необхідної умови циклу: deg(v) >= 2
        let minDeg = Math.min(...deg);
        let necCond = minDeg >= 2;

        // Перевірка достатньої умови Дірака: deg(v) >= n / 2
        let diracCond = deg.every(d => d >= n / 2);

        // Перевірка достатньої умови Оре: для всіх несуміжних x, y: deg(x) + deg(y) >= n
        let oreCond = true;
        for (let i = 0; i < n; i++) {
            for (let j = i + 1; j < n; j++) {
                if (S[i][j] === 0 && (deg[i] + deg[j] < n)) {
                    oreCond = false;
                }
            }
        }

        let checkMsg = `Необхідна умова циклу (deg ≥ 2): ${necCond ? "виконана" : "НЕ виконана"}. ` +
                       `Умова Дірака (deg ≥ ${n / 2}): ${diracCond ? "виконана" : "не виконана"}. ` +
                       `Умова Оре: ${oreCond ? "виконана" : "не виконана"}.`;

        steps.push({
            text: "Перевірили умови існування гамільтонового циклу. Запускаємо пошук із поверненням (backtracking).",
            S: copyMatrix(S), I: copyMatrix(I),
            activeEdge: -1, activeRow: -1,
            existenceCheck: checkMsg
        });

        let foundCycle = null;
        let foundPath = null;

        // Функція пошуку з поверненням (backtracking) від заданої стартової вершини
        function backtrack(curr, visited, path, recordSteps) {
            if (foundCycle) return;

            if (path.length === n) {
                // Усі вершини відвідано: перевіряємо, чи можна замкнути цикл
                if (S[curr][path[0]] === 1) {
                    foundCycle = [...path, path[0]];
                } else if (!foundPath) {
                    foundPath = [...path];
                }
                return;
            }

            for (let next = 0; next < n; next++) {
                if (S[curr][next] === 1 && !visited[next]) {
                    visited[next] = true;
                    path.push(next);

                    if (recordSteps && steps.length < 150) {
                        let currentEdges = [];
                        for (let k = 0; k < path.length - 1; k++) {
                            currentEdges.push([path[k] + 1, path[k + 1] + 1]);
                        }
                        let visitOrder = Array(n).fill(0);
                        path.forEach((vIdx, orderIdx) => visitOrder[vIdx] = orderIdx + 1);

                        steps.push({
                            text: `Переходимо з вершини ${curr + 1} у невідвідану вершину ${next + 1}.`,
                            S: copyMatrix(S), I: copyMatrix(I),
                            activeEdge: -1, activeRow: -1,
                            existenceCheck: checkMsg,
                            treeEdges: currentEdges,
                            visited: visitOrder,
                            currentNode: next + 1,
                            result: `Поточний шлях: ${path.map(x => x + 1).join(" → ")}`
                        });
                    }

                    backtrack(next, visited, path, recordSteps);
                    if (foundCycle) return;

                    // Крок назад (backtrack)
                    path.pop();
                    visited[next] = false;
                }
            }
        }

        // Спочатку шукаємо від обраної користувачем startNode
        let startIdx = startNode - 1;
        let vis = Array(n).fill(false);
        vis[startIdx] = true;
        backtrack(startIdx, vis, [startIdx], true);

        // Якщо від startNode не знайшлося, перевіряємо інші стартові вершини (важливо для маршруту!)
        if (!foundCycle) {
            for (let s = 0; s < n; s++) {
                if (s === startIdx) continue;
                let visOther = Array(n).fill(false);
                visOther[s] = true;
                backtrack(s, visOther, [s], false);
                if (foundCycle) break;
            }
        }

        if (foundCycle) {
            let cycleEdges = [];
            for (let k = 0; k < foundCycle.length - 1; k++) {
                cycleEdges.push([foundCycle[k] + 1, foundCycle[k + 1] + 1]);
            }
            let visitOrder = Array(n).fill(0);
            for (let k = 0; k < n; k++) visitOrder[foundCycle[k]] = k + 1;

            steps.push({
                text: "Пошук завершено: знайдено гамільтонів цикл!",
                S: copyMatrix(S), I: copyMatrix(I),
                activeEdge: -1, activeRow: -1,
                existenceCheck: checkMsg,
                treeEdges: cycleEdges,
                visited: visitOrder,
                currentNode: -1,
                result: `Знайдено гамільтонів цикл:\n${foundCycle.map(x => x + 1).join(" → ")}`
            });
        } else if (foundPath) {
            let pathEdges = [];
            for (let k = 0; k < foundPath.length - 1; k++) {
                pathEdges.push([foundPath[k] + 1, foundPath[k + 1] + 1]);
            }
            let visitOrder = Array(n).fill(0);
            foundPath.forEach((vIdx, orderIdx) => visitOrder[vIdx] = orderIdx + 1);

            steps.push({
                text: "Пошук завершено: гамільтонів цикл відсутній, але знайдено гамільтонів маршрут!",
                S: copyMatrix(S), I: copyMatrix(I),
                activeEdge: -1, activeRow: -1,
                existenceCheck: checkMsg,
                treeEdges: pathEdges,
                visited: visitOrder,
                currentNode: -1,
                result: `Гамільтонів цикл відсутній.\nЗнайдено гамільтонів маршрут:\n${foundPath.map(x => x + 1).join(" → ")}`
            });
        } else {
            steps.push({
                text: "Пошук завершено: у графі немає ні гамільтонового циклу, ні гамільтонового маршруту.",
                S: copyMatrix(S), I: copyMatrix(I),
                activeEdge: -1, activeRow: -1,
                existenceCheck: checkMsg,
                result: "Гамільтонів цикл та гамільтонів маршрут відсутні."
            });
        }
    }
}

function copyMatrix(matrix) {
    return matrix.map(row => [...row]);
}

// Відображення кроків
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
        if (!p) continue;
        let visitOrder = state.visited ? state.visited[i - 1] : 0;
        let fillColor = "#2563eb";
        if (state.currentNode === i) fillColor = "#facc15";
        else if (visitOrder > 0) fillColor = "#16a34a";

        circlesHtml += `<circle cx="${p.x}" cy="${p.y}" r="16" fill="${fillColor}" />`;
        circlesHtml += `<text x="${p.x}" y="${p.y + 5}" text-anchor="middle" fill="white" font-weight="bold">${i}</text>`;
        if (visitOrder > 0) {
            circlesHtml += `<text x="${p.x + 20}" y="${p.y - 10}" font-size="12" fill="black" font-weight="bold">[${visitOrder}]</text>`;
        }
    }
    document.getElementById("circles").innerHTML = circlesHtml;

    document.getElementById("matrixS").innerHTML = buildTableHtml(state.S, n, -1, -1);
    document.getElementById("matrixI").innerHTML = buildTableHtml(state.I, edges.length, state.activeRow, state.activeEdge);
    document.getElementById("existenceCheck").innerText = state.existenceCheck || "";
    document.getElementById("result").innerText = state.result || "";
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

// Кнопки
function nextStep() { if (currentStep < steps.length - 1) { currentStep++; render(); } }
function prevStep() { if (currentStep > 0) { currentStep--; render(); } }
function reset() { currentStep = 0; render(); }

initGraph();