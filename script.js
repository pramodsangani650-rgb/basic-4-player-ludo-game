const track = [
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5], [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6], [0, 7],
  [0, 8], [1, 8], [2, 8], [3, 8], [4, 8], [5, 8], [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
  [7, 14], [8, 14], [8, 13], [8, 12], [8, 11], [8, 10], [8, 9], [9, 8], [10, 8], [11, 8], [12, 8], [13, 8],
  [14, 8], [14, 7], [14, 6], [13, 6], [12, 6], [11, 6], [10, 6], [9, 6], [8, 5], [8, 4], [8, 3], [8, 2],
  [8, 1], [8, 0], [7, 0], [6, 0]
];

const players = [
  {
    id: "red",
    name: "Red",
    colorClass: "red",
    startIndex: 0,
    lane: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5], [7, 6]],
    homeSlots: [[2, 2], [2, 4], [4, 2], [4, 4]]
  },
  {
    id: "green",
    name: "Green",
    colorClass: "green",
    startIndex: 13,
    lane: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7], [6, 7]],
    homeSlots: [[2, 10], [2, 12], [4, 10], [4, 12]]
  },
  {
    id: "yellow",
    name: "Yellow",
    colorClass: "yellow",
    startIndex: 26,
    lane: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9], [7, 8]],
    homeSlots: [[10, 10], [10, 12], [12, 10], [12, 12]]
  },
  {
    id: "blue",
    name: "Blue",
    colorClass: "blue",
    startIndex: 39,
    lane: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7], [8, 7]],
    homeSlots: [[10, 2], [10, 4], [12, 2], [12, 4]]
  }
];

const safeIndices = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
const goalCell = [7, 7];
const maxSteps = 57;

const board = document.getElementById("board");
const rollButton = document.getElementById("rollButton");
const resetButton = document.getElementById("resetButton");
const diceDisplay = document.getElementById("diceDisplay");
const messageBox = document.getElementById("messageBox");
const currentPlayerName = document.getElementById("currentPlayerName");
const playersPanel = document.getElementById("playersPanel");
const turnCard = document.getElementById("turnCard");

let state = {};

function createInitialState() {
  return {
    currentPlayerIndex: 0,
    diceValue: null,
    mustMove: false,
    winner: null,
    tokens: players.map((player) =>
      Array.from({ length: 4 }, (_, tokenIndex) => ({
        playerId: player.id,
        tokenIndex,
        steps: -1
      }))
    )
  };
}

function coordKey([row, col]) {
  return `${row}-${col}`;
}

function getTokenCoord(playerIndex, token) {
  const player = players[playerIndex];

  if (token.steps === -1) {
    return player.homeSlots[token.tokenIndex];
  }

  if (token.steps >= 0 && token.steps < 52) {
    return track[(player.startIndex + token.steps) % 52];
  }

  if (token.steps >= 52 && token.steps <= maxSteps) {
    return player.lane[token.steps - 52] || goalCell;
  }

  return goalCell;
}

function isFinished(token) {
  return token.steps === maxSteps;
}

function isTokenSelectable(playerIndex, tokenIndex) {
  if (state.winner || state.diceValue === null || playerIndex !== state.currentPlayerIndex) {
    return false;
  }

  const token = state.tokens[playerIndex][tokenIndex];
  if (isFinished(token)) {
    return false;
  }

  if (token.steps === -1) {
    return state.diceValue === 6;
  }

  return token.steps + state.diceValue <= maxSteps;
}

function getSelectableTokens() {
  return state.tokens[state.currentPlayerIndex]
    .map((_, index) => index)
    .filter((index) => isTokenSelectable(state.currentPlayerIndex, index));
}

function setMessage(text) {
  messageBox.textContent = text;
}

function getPlayerColor(playerId) {
  return players.find((player) => player.id === playerId)?.colorClass || "";
}

function getTrackIndexForToken(playerIndex, token) {
  if (token.steps < 0 || token.steps >= 52) {
    return null;
  }

  return (players[playerIndex].startIndex + token.steps) % 52;
}

function updatePlayersPanel() {
  playersPanel.innerHTML = "";

  players.forEach((player, playerIndex) => {
    const finishedCount = state.tokens[playerIndex].filter(isFinished).length;
    const card = document.createElement("div");
    card.className = "player-card";
    card.style.borderLeftColor = `var(--${player.colorClass})`;

    if (playerIndex === state.currentPlayerIndex && !state.winner) {
      card.classList.add("active");
    }

    card.innerHTML = `
      <div class="player-meta">
        <span class="player-name">${player.name}</span>
        <span class="player-progress">${finishedCount}/4 tokens finished</span>
      </div>
      <strong>${playerIndex === state.currentPlayerIndex && !state.winner ? "Playing" : ""}</strong>
    `;

    playersPanel.appendChild(card);
  });
}

function createBoardCell(row, col) {
  const cell = document.createElement("div");
  cell.className = "cell";
  cell.style.gridRow = row + 1;
  cell.style.gridColumn = col + 1;

  const key = coordKey([row, col]);
  const trackMap = new Map(track.map((coord, index) => [coordKey(coord), index]));
  const laneMaps = new Map();

  players.forEach((player) => {
    player.lane.forEach((coord) => laneMaps.set(coordKey(coord), `${player.colorClass}-lane`));
  });

  if (row <= 5 && col <= 5) {
    cell.classList.add("red-zone");
  } else if (row <= 5 && col >= 9) {
    cell.classList.add("green-zone");
  } else if (row >= 9 && col >= 9) {
    cell.classList.add("yellow-zone");
  } else if (row >= 9 && col <= 5) {
    cell.classList.add("blue-zone");
  }

  if (trackMap.has(key)) {
    cell.classList.add("track");
    if (safeIndices.has(trackMap.get(key))) {
      cell.classList.add("safe");
    }
  }

  if (laneMaps.has(key)) {
    cell.classList.add(laneMaps.get(key));
  }

  if (row === goalCell[0] && col === goalCell[1]) {
    cell.classList.add("goal");
  }

  return cell;
}

function renderBoardBase() {
  board.innerHTML = "";

  for (let row = 0; row < 15; row += 1) {
    for (let col = 0; col < 15; col += 1) {
      board.appendChild(createBoardCell(row, col));
    }
  }

  players.forEach((player) => {
    player.homeSlots.forEach(([row, col]) => {
      const slot = document.createElement("div");
      slot.className = "home-slot";
      slot.style.gridRow = row + 1;
      slot.style.gridColumn = col + 1;
      board.appendChild(slot);
    });
  });
}

function renderTokens() {
  board.querySelectorAll(".token").forEach((token) => token.remove());

  state.tokens.forEach((playerTokens, playerIndex) => {
    playerTokens.forEach((token, tokenIndex) => {
      const [row, col] = getTokenCoord(playerIndex, token);
      const tokenEl = document.createElement("button");
      tokenEl.type = "button";
      tokenEl.className = `token ${players[playerIndex].colorClass}`;
      tokenEl.style.gridRow = row + 1;
      tokenEl.style.gridColumn = col + 1;
      tokenEl.setAttribute("aria-label", `${players[playerIndex].name} token ${tokenIndex + 1}`);

      if (isTokenSelectable(playerIndex, tokenIndex)) {
        tokenEl.classList.add("selectable");
      }

      if (isFinished(token)) {
        tokenEl.classList.add("finished");
      }

      tokenEl.addEventListener("click", () => handleTokenClick(playerIndex, tokenIndex));
      board.appendChild(tokenEl);
    });
  });
}

function render() {
  const currentPlayer = players[state.currentPlayerIndex];
  currentPlayerName.textContent = state.winner ? `${state.winner.name} Wins!` : currentPlayer.name;
  currentPlayerName.style.color = `var(--${state.winner ? state.winner.colorClass : currentPlayer.colorClass})`;
  turnCard.style.borderLeft = `10px solid var(--${state.winner ? state.winner.colorClass : currentPlayer.colorClass})`;
  diceDisplay.textContent = state.diceValue ?? "-";
  rollButton.disabled = state.diceValue !== null || Boolean(state.winner);
  updatePlayersPanel();
  renderTokens();
}

function advanceTurn(extraTurn = false) {
  if (!extraTurn) {
    state.currentPlayerIndex = (state.currentPlayerIndex + 1) % players.length;
  }
  state.diceValue = null;
  state.mustMove = false;
}

function captureOpponentsIfNeeded(playerIndex, movedToken) {
  const trackIndex = getTrackIndexForToken(playerIndex, movedToken);

  if (trackIndex === null || safeIndices.has(trackIndex)) {
    return 0;
  }

  let captured = 0;

  state.tokens.forEach((playerTokens, otherPlayerIndex) => {
    if (otherPlayerIndex === playerIndex) {
      return;
    }

    playerTokens.forEach((token) => {
      const otherTrackIndex = getTrackIndexForToken(otherPlayerIndex, token);
      if (otherTrackIndex === trackIndex) {
        token.steps = -1;
        captured += 1;
      }
    });
  });

  return captured;
}

function handleMove(playerIndex, tokenIndex) {
  const player = players[playerIndex];
  const token = state.tokens[playerIndex][tokenIndex];
  const dice = state.diceValue;

  if (dice === null || !isTokenSelectable(playerIndex, tokenIndex)) {
    return;
  }

  const wasAtHome = token.steps === -1;

  if (wasAtHome) {
    token.steps = 0;
  } else {
    token.steps += dice;
  }

  const captured = captureOpponentsIfNeeded(playerIndex, token);
  const finishedCount = state.tokens[playerIndex].filter(isFinished).length;

  if (finishedCount === 4) {
    state.winner = player;
    setMessage(`${player.name} wins the game with all 4 tokens home.`);
    state.diceValue = null;
    render();
    return;
  }

  const destination = isFinished(token)
    ? "the final home cell"
    : wasAtHome
      ? "the board"
      : `${dice} steps forward`;

  if (captured > 0) {
    setMessage(`${player.name} moved token ${tokenIndex + 1} to ${destination} and captured ${captured} token${captured > 1 ? "s" : ""}.`);
  } else if (dice === 6) {
    setMessage(`${player.name} moved token ${tokenIndex + 1} to ${destination} and gets another turn for rolling 6.`);
  } else {
    setMessage(`${player.name} moved token ${tokenIndex + 1} to ${destination}.`);
  }

  const extraTurn = dice === 6;
  advanceTurn(extraTurn);
  render();
}

function handleTokenClick(playerIndex, tokenIndex) {
  handleMove(playerIndex, tokenIndex);
}

function handleRoll() {
  if (state.diceValue !== null || state.winner) {
    return;
  }

  const currentPlayer = players[state.currentPlayerIndex];
  state.diceValue = Math.floor(Math.random() * 6) + 1;

  const selectableTokens = getSelectableTokens();

  if (selectableTokens.length === 0) {
    if (state.diceValue === 6) {
      setMessage(`${currentPlayer.name} rolled 6, but no token can move. ${currentPlayer.name} still gets another roll.`);
      advanceTurn(true);
    } else {
      setMessage(`${currentPlayer.name} rolled ${state.diceValue}, but no move is available. Turn passes to the next player.`);
      advanceTurn(false);
    }
    render();
    return;
  }

  if (selectableTokens.length === 1) {
    setMessage(`${currentPlayer.name} rolled ${state.diceValue}. Token ${selectableTokens[0] + 1} is the only valid move, so click it to continue.`);
  } else {
    setMessage(`${currentPlayer.name} rolled ${state.diceValue}. Choose one highlighted token.`);
  }

  render();
}

function resetGame() {
  state = createInitialState();
  setMessage("Red starts. Roll the dice to begin.");
  render();
}

rollButton.addEventListener("click", handleRoll);
resetButton.addEventListener("click", resetGame);

renderBoardBase();
resetGame();