const STANDARD_NODES = Object.freeze([
  { id: 'A', x: 0.14, y: 0.50 },
  { id: 'B', x: 0.36, y: 0.22 },
  { id: 'C', x: 0.36, y: 0.78 },
  { id: 'D', x: 0.64, y: 0.22 },
  { id: 'E', x: 0.64, y: 0.78 },
  { id: 'F', x: 0.86, y: 0.50 }
]);

export const CORE_CODE_ALGORITHMS = Object.freeze([
  {
    id: 'bfs',
    name: { pt: 'Busca em Largura (BFS)', en: 'Breadth-First Search (BFS)' },
    complexity: 'O(V + E)',
    directed: false,
    nodes: STANDARD_NODES,
    edges: [
      { from: 'A', to: 'B', weight: null },
      { from: 'A', to: 'C', weight: null },
      { from: 'B', to: 'D', weight: null },
      { from: 'B', to: 'E', weight: null },
      { from: 'C', to: 'E', weight: null },
      { from: 'D', to: 'F', weight: null },
      { from: 'E', to: 'F', weight: null }
    ],
    solutionOrder: ['A', 'B', 'C', 'D', 'E', 'F'],
    solutionEdges: [['A', 'B'], ['A', 'C'], ['B', 'D'], ['B', 'E'], ['D', 'F']],
    codeLines: {
      pt: [
        'fila.enfileirar(origem); visitado[origem] = true;',
        'while (!fila.vazia()) {',
        '  const atual = ___GAP___;',
        '  for (const viz of adj[atual]) {',
        '    if (!visitado[viz]) {',
        '      visitado[viz] = true; fila.enfileirar(viz);',
        '    }',
        '  }',
        '}'
      ],
      en: [
        'queue.enqueue(start); visited[start] = true;',
        'while (!queue.isEmpty()) {',
        '  const current = ___GAP___;',
        '  for (const next of adj[current]) {',
        '    if (!visited[next]) {',
        '      visited[next] = true; queue.enqueue(next);',
        '    }',
        '  }',
        '}'
      ]
    },
    options: [
      {
        id: 'bfs-ok',
        code: { pt: 'fila.desenfileirar()', en: 'queue.dequeue()' },
        isCorrect: true,
        bugType: null,
        feedback: {
          pt: 'FIFO validado! A fila garante expansão por camadas de menor distância em saltos.',
          en: 'FIFO validated! Dequeuing from the front ensures level-by-level traversal.'
        }
      },
      {
        id: 'bfs-stack',
        code: { pt: 'fila.removerUltimo()', en: 'queue.popBack()' },
        isCorrect: false,
        bugType: 'wrong_order',
        feedback: {
          pt: 'BUG: Remover do final transforma a fila em pilha (LIFO), quebrando a ordem em largura!',
          en: 'BUG: Popping from the back turns the queue into a stack (LIFO), breaking breadth order!'
        }
      },
      {
        id: 'bfs-peek',
        code: { pt: 'fila.espiarPrimeiro()', en: 'queue.peekFront()' },
        isCorrect: false,
        bugType: 'infinite_loop',
        feedback: {
          pt: 'BUG: Apenas espiar nunca esvazia a fila — o laço entra em loop infinito!',
          en: 'BUG: Peeking never removes the vertex — the while loop runs forever!'
        }
      }
    ]
  },

  {
    id: 'dfs',
    name: { pt: 'Busca em Profundidade (DFS)', en: 'Depth-First Search (DFS)' },
    complexity: 'O(V + E)',
    directed: false,
    nodes: STANDARD_NODES,
    edges: [
      { from: 'A', to: 'B', weight: null },
      { from: 'A', to: 'C', weight: null },
      { from: 'B', to: 'C', weight: null },
      { from: 'B', to: 'D', weight: null },
      { from: 'C', to: 'E', weight: null },
      { from: 'D', to: 'F', weight: null },
      { from: 'E', to: 'F', weight: null }
    ],
    solutionOrder: ['A', 'B', 'D', 'F', 'E', 'C'],
    solutionEdges: [['A', 'B'], ['B', 'D'], ['D', 'F'], ['F', 'E'], ['E', 'C']],
    codeLines: {
      pt: [
        'function dfs(u, visitado) {',
        '  visitado[u] = true;',
        '  for (const v of adj[u]) {',
        '    ___GAP___',
        '      dfs(v, visitado);',
        '  }',
        '}'
      ],
      en: [
        'function dfs(u, visited) {',
        '  visited[u] = true;',
        '  for (const v of adj[u]) {',
        '    ___GAP___',
        '      dfs(v, visited);',
        '  }',
        '}'
      ]
    },
    options: [
      {
        id: 'dfs-ok',
        code: { pt: 'if (!visitado[v])', en: 'if (!visited[v])' },
        isCorrect: true,
        bugType: null,
        feedback: {
          pt: 'Guarda de visitação correta! Evita revisitar ciclos e mantém custo O(V + E).',
          en: 'Visited guard confirmed! Prevents revisiting cycles and keeps O(V + E) time.'
        }
      },
      {
        id: 'dfs-cycle',
        code: { pt: 'if (visitado[u])', en: 'if (visited[u])' },
        isCorrect: false,
        bugType: 'infinite_loop',
        feedback: {
          pt: 'BUG: visitado[u] é sempre true! A recursão revisita ciclos até causar Stack Overflow!',
          en: 'BUG: visited[u] is always true! Recursion loops across cycles into Stack Overflow!'
        }
      },
      {
        id: 'dfs-stop',
        code: { pt: 'if (visitado[v]) return;', en: 'if (visited[v]) return;' },
        isCorrect: false,
        bugType: 'unvisited_leak',
        feedback: {
          pt: 'BUG: Dar return ao achar 1 vizinho já visitado aborta os demais ramos do grafo!',
          en: 'BUG: Returning on a visited neighbor aborts the remaining branches of the graph!'
        }
      }
    ]
  },

  {
    id: 'dijkstra',
    name: { pt: 'Dijkstra (Caminho Mínimo)', en: "Dijkstra's Shortest Path" },
    complexity: 'O(E log V)',
    directed: false,
    nodes: STANDARD_NODES,
    edges: [
      { from: 'A', to: 'B', weight: 2 },
      { from: 'A', to: 'C', weight: 6 },
      { from: 'B', to: 'C', weight: 3 },
      { from: 'B', to: 'D', weight: 5 },
      { from: 'C', to: 'E', weight: 2 },
      { from: 'D', to: 'F', weight: 2 },
      { from: 'E', to: 'F', weight: 1 }
    ],
    solutionOrder: ['A', 'B', 'C', 'E', 'F', 'D'],
    solutionEdges: [['A', 'B'], ['B', 'C'], ['C', 'E'], ['E', 'F'], ['B', 'D']],
    codeLines: {
      pt: [
        'const u = minHeap.extrairMin();',
        'for (const { v, peso } of adj[u]) {',
        '  const novaDist = dist[u] + peso;',
        '  if (___GAP___) {',
        '    dist[v] = novaDist;',
        '    minHeap.atualizar(v, novaDist);',
        '  }',
        '}'
      ],
      en: [
        'const u = minHeap.extractMin();',
        'for (const { v, weight } of adj[u]) {',
        '  const newDist = dist[u] + weight;',
        '  if (___GAP___) {',
        '    dist[v] = newDist;',
        '    minHeap.decreaseKey(v, newDist);',
        '  }',
        '}'
      ]
    },
    options: [
      {
        id: 'dijk-ok',
        code: { pt: 'novaDist < dist[v]', en: 'newDist < dist[v]' },
        isCorrect: true,
        bugType: null,
        feedback: {
          pt: 'Relaxamento correto! Só atualizamos a distância quando encontramos um caminho menor.',
          en: 'Relaxation valid! We only update dist[v] when a strictly shorter path is found.'
        }
      },
      {
        id: 'dijk-max',
        code: { pt: 'novaDist > dist[v]', en: 'newDist > dist[v]' },
        isCorrect: false,
        bugType: 'wrong_weight',
        feedback: {
          pt: 'BUG: Sinal invertido! Como dist[v] inicia em ∞, nenhum caminho ótimo será relaxado!',
          en: 'BUG: Inverted sign! Since dist[v] starts at ∞, optimal paths never get relaxed!'
        }
      },
      {
        id: 'dijk-edge',
        code: { pt: 'peso < dist[v]', en: 'weight < dist[v]' },
        isCorrect: false,
        bugType: 'wrong_weight',
        feedback: {
          pt: 'BUG: Ignorou dist[u]! Comparar apenas o peso local despreza o custo acumulado.',
          en: 'BUG: Ignored dist[u]! Comparing only the edge weight loses accumulated path cost.'
        }
      }
    ]
  },

  {
    id: 'prim',
    name: { pt: 'Algoritmo de Prim (AGM)', en: "Prim's Algorithm (MST)" },
    complexity: 'O(E log V)',
    directed: false,
    nodes: STANDARD_NODES,
    edges: [
      { from: 'A', to: 'B', weight: 3 },
      { from: 'A', to: 'C', weight: 1 },
      { from: 'B', to: 'C', weight: 4 },
      { from: 'B', to: 'D', weight: 2 },
      { from: 'C', to: 'E', weight: 5 },
      { from: 'D', to: 'E', weight: 2 },
      { from: 'D', to: 'F', weight: 6 },
      { from: 'E', to: 'F', weight: 1 }
    ],
    solutionOrder: ['A', 'C', 'B', 'D', 'E', 'F'],
    solutionEdges: [['A', 'C'], ['A', 'B'], ['B', 'D'], ['D', 'E'], ['E', 'F']],
    codeLines: {
      pt: [
        'const u = heap.extrairMin();',
        'naAGM[u] = true;',
        'for (const { v, peso } of adj[u]) {',
        '  if (___GAP___) {',
        '    chave[v] = peso; pai[v] = u;',
        '    heap.atualizar(v, peso);',
        '  }',
        '}'
      ],
      en: [
        'const u = heap.extractMin();',
        'inMST[u] = true;',
        'for (const { v, weight } of adj[u]) {',
        '  if (___GAP___) {',
        '    key[v] = weight; parent[v] = u;',
        '    heap.decreaseKey(v, weight);',
        '  }',
        '}'
      ]
    },
    options: [
      {
        id: 'prim-ok',
        code: { pt: '!naAGM[v] && peso < chave[v]', en: '!inMST[v] && weight < key[v]' },
        isCorrect: true,
        bugType: null,
        feedback: {
          pt: 'Corte seguro garantido! Seleciona apenas a menor aresta para vértices fora da AGM.',
          en: 'Safe cut confirmed! Selects only the lightest edge crossing to vertices outside MST.'
        }
      },
      {
        id: 'prim-cycle',
        code: { pt: 'peso < chave[v]', en: 'weight < key[v]' },
        isCorrect: false,
        bugType: 'cycle_created',
        feedback: {
          pt: 'BUG: Sem checar !naAGM[v], o algoritmo re-conecta vértices já na árvore criando ciclos!',
          en: 'BUG: Without !inMST[v], the algorithm reconnects already-added nodes forming cycles!'
        }
      },
      {
        id: 'prim-heavy',
        code: { pt: '!naAGM[v] && peso > chave[v]', en: '!inMST[v] && weight > key[v]' },
        isCorrect: false,
        bugType: 'wrong_weight',
        feedback: {
          pt: 'BUG: Sinal trocado! Isso busca arestas mais pesadas em vez da Árvore Geradora Mínima.',
          en: 'BUG: Flipped sign! This prefers heavier edges instead of the Minimum Spanning Tree.'
        }
      }
    ]
  },

  {
    id: 'kruskal',
    name: { pt: 'Algoritmo de Kruskal (AGM)', en: "Kruskal's Algorithm (MST)" },
    complexity: 'O(E log V)',
    directed: false,
    nodes: STANDARD_NODES,
    edges: [
      { from: 'A', to: 'B', weight: 1 },
      { from: 'B', to: 'C', weight: 2 },
      { from: 'A', to: 'C', weight: 5 },
      { from: 'B', to: 'D', weight: 4 },
      { from: 'C', to: 'E', weight: 3 },
      { from: 'D', to: 'E', weight: 6 },
      { from: 'D', to: 'F', weight: 2 },
      { from: 'E', to: 'F', weight: 1 }
    ],
    solutionOrder: ['A', 'B', 'E', 'F', 'C', 'D'],
    solutionEdges: [['A', 'B'], ['E', 'F'], ['B', 'C'], ['D', 'F'], ['C', 'E']],
    codeLines: {
      pt: [
        'arestas.sort((a, b) => a.peso - b.peso);',
        'for (const { u, v, peso } of arestas) {',
        '  if (___GAP___) {',
        '    agm.push({ u, v, peso });',
        '    dsu.union(u, v);',
        '  }',
        '}'
      ],
      en: [
        'edges.sort((a, b) => a.weight - b.weight);',
        'for (const { u, v, weight } of edges) {',
        '  if (___GAP___) {',
        '    mst.push({ u, v, weight });',
        '    dsu.union(u, v);',
        '  }',
        '}'
      ]
    },
    options: [
      {
        id: 'kruskal-ok',
        code: { pt: 'dsu.find(u) !== dsu.find(v)', en: 'dsu.find(u) !== dsu.find(v)' },
        isCorrect: true,
        bugType: null,
        feedback: {
          pt: 'Union-Find perfeito! Só unimos componentes distintos, garantindo uma floresta acíclica.',
          en: 'Union-Find verified! Merging only disjoint sets keeps the spanning tree acyclic.'
        }
      },
      {
        id: 'kruskal-same',
        code: { pt: 'dsu.find(u) === dsu.find(v)', en: 'dsu.find(u) === dsu.find(v)' },
        isCorrect: false,
        bugType: 'cycle_created',
        feedback: {
          pt: 'BUG: Comparação invertida! Aceitar arestas do mesmo conjunto cria ciclos imediatamente!',
          en: 'BUG: Inverted check! Accepting edges in the same set only connects cycles!'
        }
      },
      {
        id: 'kruskal-always',
        code: { pt: 'u !== v', en: 'u !== v' },
        isCorrect: false,
        bugType: 'cycle_created',
        feedback: {
          pt: 'BUG: u !== v só evita auto-laços, mas deixa fechar triângulos e ciclos redundantes!',
          en: 'BUG: u !== v only blocks self-loops, allowing redundant cycles across the network!'
        }
      }
    ]
  },

  {
    id: 'topo-kahn',
    name: { pt: 'Ordenação Topológica (Kahn)', en: "Topological Sort (Kahn's)" },
    complexity: 'O(V + E)',
    directed: true,
    nodes: STANDARD_NODES,
    edges: [
      { from: 'A', to: 'B', weight: null },
      { from: 'A', to: 'C', weight: null },
      { from: 'B', to: 'D', weight: null },
      { from: 'C', to: 'D', weight: null },
      { from: 'C', to: 'E', weight: null },
      { from: 'D', to: 'F', weight: null },
      { from: 'E', to: 'F', weight: null }
    ],
    solutionOrder: ['A', 'B', 'C', 'D', 'E', 'F'],
    solutionEdges: [['A', 'B'], ['A', 'C'], ['B', 'D'], ['C', 'D'], ['C', 'E'], ['D', 'F'], ['E', 'F']],
    codeLines: {
      pt: [
        'const u = fila.desenfileirar();',
        'ordem.push(u);',
        'for (const v of adj[u]) {',
        '  ___GAP___',
        '  if (grauEntrada[v] === 0) fila.enfileirar(v);',
        '}'
      ],
      en: [
        'const u = queue.dequeue();',
        'order.push(u);',
        'for (const v of adj[u]) {',
        '  ___GAP___',
        '  if (inDegree[v] === 0) queue.enqueue(v);',
        '}'
      ]
    },
    options: [
      {
        id: 'kahn-ok',
        code: { pt: 'grauEntrada[v] -= 1;', en: 'inDegree[v] -= 1;' },
        isCorrect: true,
        bugType: null,
        feedback: {
          pt: 'Dependência resolvida! Quando o grau de entrada zera, o vértice está pronto para execução.',
          en: 'Dependency cleared! Once in-degree hits zero, the task is unlocked in topological order.'
        }
      },
      {
        id: 'kahn-inc',
        code: { pt: 'grauEntrada[v] += 1;', en: 'inDegree[v] += 1;' },
        isCorrect: false,
        bugType: 'deadlock',
        feedback: {
          pt: 'BUG: Incrementar o grau trava todos os pré-requisitos em Deadlock permanente!',
          en: 'BUG: Incrementing in-degree traps every downstream dependency in permanent Deadlock!'
        }
      },
      {
        id: 'kahn-zero',
        code: { pt: 'grauEntrada[v] = 0;', en: 'inDegree[v] = 0;' },
        isCorrect: false,
        bugType: 'wrong_order',
        feedback: {
          pt: 'BUG: Zerar direto ignora outros pré-requisitos pendentes, executando fora de ordem!',
          en: 'BUG: Forcing zero ignores remaining prerequisites, executing tasks out of order!'
        }
      }
    ]
  }
]);
