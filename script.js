const STORAGE_KEY = "wordly-cards-v1";

const starterCards = [
  {
    id: "starter-1",
    word: "serendipity",
    pronunciation: "/ˌserənˈdipəti/",
    meaning: "意外發現美好事物的能力",
    example: "Finding this quiet café was pure serendipity.",
    mastered: false,
  },
  {
    id: "starter-2",
    word: "eloquent",
    pronunciation: "/ˈeləkwənt/",
    meaning: "雄辯的；有說服力的",
    example: "Her eloquent speech inspired everyone in the room.",
    mastered: false,
  },
  {
    id: "starter-3",
    word: "resilient",
    pronunciation: "/rɪˈzɪliənt/",
    meaning: "有韌性的；能迅速恢復的",
    example: "The resilient team recovered quickly after the setback.",
    mastered: false,
  },
];

const elements = {
  flashcard: document.querySelector("#flashcard"),
  frontWord: document.querySelector("#frontWord"),
  frontPronunciation: document.querySelector("#frontPronunciation"),
  backMeaning: document.querySelector("#backMeaning"),
  backExample: document.querySelector("#backExample"),
  cardCounter: document.querySelector("#cardCounter"),
  progressBar: document.querySelector("#progressBar"),
  totalCount: document.querySelector("#totalCount"),
  masteredCount: document.querySelector("#masteredCount"),
  wordList: document.querySelector("#wordList"),
  searchInput: document.querySelector("#searchInput"),
  previousButton: document.querySelector("#previousButton"),
  nextButton: document.querySelector("#nextButton"),
  masteredButton: document.querySelector("#masteredButton"),
  clearButton: document.querySelector("#clearButton"),
  openAddButton: document.querySelector("#openAddButton"),
  addDialog: document.querySelector("#addDialog"),
  closeDialogButton: document.querySelector("#closeDialogButton"),
  cardForm: document.querySelector("#cardForm"),
  wordInput: document.querySelector("#wordInput"),
  toast: document.querySelector("#toast"),
};

let cards = loadCards();
let currentIndex = 0;
let toastTimer;

function loadCards() {
  try {
    const savedCards = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (Array.isArray(savedCards)) {
      return savedCards;
    }
  } catch (error) {
    console.warn("無法讀取已儲存的單字卡", error);
  }
  return starterCards;
}

function saveCards() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cards));
  } catch (error) {
    console.error("無法儲存單字卡", error);
    showToast("儲存失敗，請檢查瀏覽器設定");
  }
}

function currentCard() {
  return cards[currentIndex];
}

function resetCardFlip() {
  elements.flashcard.classList.remove("is-flipped");
}

function render() {
  const card = currentCard();
  const mastered = cards.filter((item) => item.mastered).length;

  elements.totalCount.textContent = cards.length;
  elements.masteredCount.textContent = mastered;

  if (!card) {
    elements.frontWord.textContent = "開始新增單字";
    elements.frontPronunciation.textContent = "點擊「新增單字」建立第一張卡片";
    elements.backMeaning.textContent = "你的單字庫目前是空的";
    elements.backExample.textContent = "";
    elements.cardCounter.textContent = "0 / 0";
    elements.progressBar.style.width = "0";
    elements.masteredButton.disabled = true;
    elements.previousButton.disabled = true;
    elements.nextButton.disabled = true;
  } else {
    elements.frontWord.textContent = card.word;
    elements.frontPronunciation.textContent = card.pronunciation || "點擊翻面查看意思";
    elements.backMeaning.textContent = card.meaning;
    elements.backExample.textContent = card.example || "";
    elements.cardCounter.textContent = `${currentIndex + 1} / ${cards.length}`;
    elements.progressBar.style.width = `${((currentIndex + 1) / cards.length) * 100}%`;
    elements.masteredButton.disabled = false;
    elements.previousButton.disabled = cards.length < 2;
    elements.nextButton.disabled = cards.length < 2;
    elements.masteredButton.innerHTML = card.mastered
      ? '<span aria-hidden="true">↺</span> 重新複習'
      : '<span aria-hidden="true">✓</span> 我記得了';
  }

  renderWordList();
  resetCardFlip();
}

function renderWordList() {
  const query = elements.searchInput.value.trim().toLowerCase();
  const filteredCards = cards
    .map((card, index) => ({ card, index }))
    .filter(({ card }) =>
      `${card.word} ${card.meaning}`.toLowerCase().includes(query),
    );

  if (filteredCards.length === 0) {
    elements.wordList.innerHTML = `
      <div class="empty-list">
        ${cards.length ? "找不到符合的單字。" : "你的單字庫是空的。<br />點擊「新增單字」開始吧。"}
      </div>
    `;
    return;
  }

  elements.wordList.innerHTML = filteredCards
    .map(
      ({ card, index }) => `
        <button class="word-item ${index === currentIndex ? "is-active" : ""}" type="button" data-index="${index}">
          <span>
            <strong>${escapeHtml(card.word)}</strong>
            <span>${escapeHtml(card.meaning)}</span>
          </span>
          <i class="mastery-dot ${card.mastered ? "is-mastered" : ""}" aria-label="${card.mastered ? "已掌握" : "尚未掌握"}"></i>
        </button>
      `,
    )
    .join("");
}

function escapeHtml(value) {
  const container = document.createElement("div");
  container.textContent = value;
  return container.innerHTML;
}

function moveCard(direction) {
  if (cards.length < 2) return;
  currentIndex = (currentIndex + direction + cards.length) % cards.length;
  render();
}

function toggleMastered() {
  const card = currentCard();
  if (!card) return;
  card.mastered = !card.mastered;
  saveCards();
  render();
  showToast(card.mastered ? "已標記為掌握" : "已移回複習清單");
}

function showToast(message) {
  clearTimeout(toastTimer);
  elements.toast.textContent = message;
  elements.toast.classList.add("is-visible");
  toastTimer = setTimeout(() => {
    elements.toast.classList.remove("is-visible");
  }, 1800);
}

function openDialog() {
  elements.addDialog.showModal();
  setTimeout(() => elements.wordInput.focus(), 0);
}

function closeDialog() {
  elements.addDialog.close();
  elements.cardForm.reset();
}

function addCard(event) {
  event.preventDefault();
  const formData = new FormData(elements.cardForm);
  const card = {
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    word: formData.get("word").trim(),
    pronunciation: formData.get("pronunciation").trim(),
    meaning: formData.get("meaning").trim(),
    example: formData.get("example").trim(),
    mastered: false,
  };

  if (!card.word || !card.meaning) return;

  cards.push(card);
  currentIndex = cards.length - 1;
  saveCards();
  closeDialog();
  render();
  showToast("單字卡已加入");
}

function clearCards() {
  if (!cards.length) return;
  if (!window.confirm("確定要清除所有單字卡嗎？此動作無法復原。")) return;
  cards = [];
  currentIndex = 0;
  saveCards();
  render();
  showToast("已清除所有單字");
}

elements.flashcard.addEventListener("click", () => {
  elements.flashcard.classList.toggle("is-flipped");
});

elements.flashcard.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    elements.flashcard.classList.toggle("is-flipped");
  }
});

elements.previousButton.addEventListener("click", () => moveCard(-1));
elements.nextButton.addEventListener("click", () => moveCard(1));
elements.masteredButton.addEventListener("click", toggleMastered);
elements.searchInput.addEventListener("input", renderWordList);
elements.clearButton.addEventListener("click", clearCards);
elements.openAddButton.addEventListener("click", openDialog);
elements.closeDialogButton.addEventListener("click", closeDialog);
elements.cardForm.addEventListener("submit", addCard);

elements.wordList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-index]");
  if (!button) return;
  currentIndex = Number(button.dataset.index);
  render();
});

elements.addDialog.addEventListener("click", (event) => {
  if (event.target === elements.addDialog) closeDialog();
});

render();
