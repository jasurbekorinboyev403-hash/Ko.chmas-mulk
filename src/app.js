const PROPERTY_TYPE_OPTIONS = ["House", "Land", "Office"];

const CONTRACT_ABI = [
  "function registerProperty(uint8 propertyType,string cadastralNumber,string physicalAddress,uint256 areaSqM,string metadataURI) returns (uint256)",
  "function verifyOwner(uint256 propertyId,bool approved,string note)",
  "function transferProperty(uint256 propertyId,address newOwner,uint256 salePrice,string note)",
  "function addDocument(uint256 propertyId,string name,string documentURI,bytes32 documentHash)",
  "function grantAccess(uint256 propertyId,address account)",
  "function revokeAccess(uint256 propertyId,address account)",
  "function getProperty(uint256 propertyId) view returns ((uint256 id,uint8 propertyType,string cadastralNumber,string physicalAddress,uint256 areaSqM,address currentOwner,bool ownerVerified,string metadataURI,uint256 createdAt,uint256 updatedAt,bool exists))",
  "function getPropertyDocuments(uint256 propertyId) view returns ((string name,string documentURI,bytes32 documentHash,address uploadedBy,uint256 uploadedAt)[])",
  "function getPropertyHistory(uint256 propertyId) view returns ((string action,address actor,address fromOwner,address toOwner,uint256 price,string note,uint256 timestamp)[])"
];

const els = {
  modeBadge: document.querySelector("#modeBadge"),
  walletAddress: document.querySelector("#walletAddress"),
  connectWalletBtn: document.querySelector("#connectWalletBtn"),
  activateChainBtn: document.querySelector("#activateChainBtn"),
  resetDemoBtn: document.querySelector("#resetDemoBtn"),
  contractAddressInput: document.querySelector("#contractAddressInput"),
  appNotice: document.querySelector("#appNotice"),
  registerForm: document.querySelector("#registerForm"),
  verifyForm: document.querySelector("#verifyForm"),
  transferForm: document.querySelector("#transferForm"),
  documentForm: document.querySelector("#documentForm"),
  accessForm: document.querySelector("#accessForm"),
  lookupForm: document.querySelector("#lookupForm"),
  propertyDetails: document.querySelector("#propertyDetails"),
  activityFeed: document.querySelector("#activityFeed"),
  statProperties: document.querySelector("#statProperties"),
  statDocuments: document.querySelector("#statDocuments"),
  statTransfers: document.querySelector("#statTransfers"),
  statVerified: document.querySelector("#statVerified")
};

const state = {
  mode: "demo",
  account: null,
  provider: null,
  signer: null,
  contract: null,
  activePropertyId: 1,
  demo: loadDemoState()
};

function zeroAddress() {
  return "0x0000000000000000000000000000000000000000";
}

function loadDemoState() {
  const saved = localStorage.getItem("realestate-chain-demo");
  if (saved) return JSON.parse(saved);
  return createSeedState();
}

function createSeedState() {
  const now = Date.now();

  return {
    nextId: 3,
    properties: [
      {
        id: 1,
        propertyType: "House",
        cadastralNumber: "UZ-TK-2026-1001",
        physicalAddress: "Toshkent sh., Yunusobod 19-daha, 12-uy",
        areaSqM: 180,
        currentOwner: "0x8A14D7c90F9C32415D8e9a33d2A5d0d53A8Cc111",
        ownerVerified: true,
        metadataURI: "ipfs://sample-house",
        createdAt: now - 345600000,
        updatedAt: now - 43200000,
        accessList: [
          "0x8A14D7c90F9C32415D8e9a33d2A5d0d53A8Cc111",
          "0x7D6A3cF0fF0aEfbfE9Aa89D11998F8B4A1b3c222"
        ]
      },
      {
        id: 2,
        propertyType: "Office",
        cadastralNumber: "UZ-TK-2026-1002",
        physicalAddress: "Toshkent city biznes markazi, 4-qavat",
        areaSqM: 420,
        currentOwner: "0x75A0b7c2E7757E92621045c30f1dA2f72923d333",
        ownerVerified: false,
        metadataURI: "ipfs://sample-office",
        createdAt: now - 172800000,
        updatedAt: now - 28800000,
        accessList: ["0x75A0b7c2E7757E92621045c30f1dA2f72923d333"]
      }
    ],
    documents: {
      1: [
        {
          name: "Kadastr guvohnomasi",
          documentURI: "ipfs://house-certificate",
          documentHash: "0x1b93eb82f2d0b7e7cb4a51d3f76dcb43b5d808f6c72e8d6d0e8a1a88dacc0001",
          uploadedBy: "0x8A14D7c90F9C32415D8e9a33d2A5d0d53A8Cc111",
          uploadedAt: now - 259200000
        }
      ],
      2: []
    },
    history: {
      1: [
        {
          action: "REGISTERED",
          actor: "0x8A14D7c90F9C32415D8e9a33d2A5d0d53A8Cc111",
          fromOwner: zeroAddress(),
          toOwner: "0x8A14D7c90F9C32415D8e9a33d2A5d0d53A8Cc111",
          price: 0,
          note: "Mulk blockchain'da ro'yxatdan o'tkazildi",
          timestamp: now - 345600000
        },
        {
          action: "OWNER_VERIFIED",
          actor: "0x7D6A3cF0fF0aEfbfE9Aa89D11998F8B4A1b3c222",
          fromOwner: "0x8A14D7c90F9C32415D8e9a33d2A5d0d53A8Cc111",
          toOwner: "0x8A14D7c90F9C32415D8e9a33d2A5d0d53A8Cc111",
          price: 0,
          note: "Davlat registratori tomonidan tasdiqlandi",
          timestamp: now - 172800000
        }
      ],
      2: [
        {
          action: "REGISTERED",
          actor: "0x75A0b7c2E7757E92621045c30f1dA2f72923d333",
          fromOwner: zeroAddress(),
          toOwner: "0x75A0b7c2E7757E92621045c30f1dA2f72923d333",
          price: 0,
          note: "Ofis mulki ro'yxatdan o'tkazildi",
          timestamp: now - 172800000
        }
      ]
    }
  };
}

function persistDemoState() {
  localStorage.setItem("realestate-chain-demo", JSON.stringify(state.demo));
}

function resetDemoState() {
  state.demo = createSeedState();
  persistDemoState();
  calculateStats();
  renderActivityFeed();
  lookupProperty(1);
  showNotice("Demo ma'lumotlari qayta tiklandi.", "success");
}

function shortAddress(value) {
  if (!value || value === zeroAddress()) return "0x0";
  return `${value.slice(0, 6)}...${value.slice(-4)}`;
}

function formatDate(timestamp) {
  return new Date(Number(timestamp)).toLocaleString("uz-UZ");
}

function showNotice(message, tone = "") {
  els.appNotice.textContent = message;
  els.appNotice.className = `notice${tone ? ` ${tone}` : ""}`;
}

function isLikelyAddress(value) {
  return /^0x[a-fA-F0-9]{40}$/.test(String(value).trim());
}

function isValidHash(value) {
  return /^0x[a-fA-F0-9]{64}$/.test(String(value).trim());
}

function requirePositiveId(value) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new Error("Property ID 1 dan katta bo'lishi kerak.");
  }
  return parsed;
}

function refreshActiveProperty(propertyId) {
  state.activePropertyId = Number(propertyId);
  lookupProperty(state.activePropertyId);
}

async function runAction(task, successMessage) {
  try {
    await task();
    if (successMessage) showNotice(successMessage, "success");
  } catch (error) {
    const message = error?.shortMessage || error?.message || "Noma'lum xatolik yuz berdi.";
    showNotice(message, "error");
  }
}

function toPropertyTypeIndex(type) {
  return PROPERTY_TYPE_OPTIONS.indexOf(type);
}

function toPropertyTypeLabel(index) {
  return PROPERTY_TYPE_OPTIONS[Number(index)] ?? "Unknown";
}

function updateModeUi() {
  els.modeBadge.textContent = state.mode === "demo" ? "Demo rejim" : "On-chain rejim";
  els.modeBadge.className = `badge ${state.mode === "demo" ? "demo" : "chain"}`;
  els.walletAddress.textContent = state.account ? shortAddress(state.account) : "Hamyon ulanmagan";
}

function calculateStats() {
  const properties = state.demo.properties.length;
  const documents = Object.values(state.demo.documents).reduce((sum, list) => sum + list.length, 0);
  const transfers = Object.values(state.demo.history).flat().filter((item) => item.action === "TRANSFERRED").length;
  const verified = state.demo.properties.filter((item) => item.ownerVerified).length;
  els.statProperties.textContent = String(properties);
  els.statDocuments.textContent = String(documents);
  els.statTransfers.textContent = String(transfers);
  els.statVerified.textContent = String(verified);
}

function renderActivityFeed() {
  const items = Object.values(state.demo.history)
    .flat()
    .sort((a, b) => Number(b.timestamp) - Number(a.timestamp))
    .slice(0, 8);

  els.activityFeed.innerHTML = items
    .map(
      (item) => `
        <article class="timeline-item">
          <header>
            <span class="tag ${item.action.includes("REJECTED") ? "warn" : ""}">${item.action}</span>
            <span>${formatDate(item.timestamp)}</span>
          </header>
          <div><strong>Actor:</strong> <span class="mono">${shortAddress(item.actor)}</span></div>
          <div><strong>From:</strong> <span class="mono">${shortAddress(item.fromOwner)}</span></div>
          <div><strong>To:</strong> <span class="mono">${shortAddress(item.toOwner)}</span></div>
          <div><strong>Note:</strong> ${item.note}</div>
        </article>
      `
    )
    .join("");
}

function renderPropertyDetails(property, documents, history) {
  if (!property) {
    els.propertyDetails.innerHTML = '<div class="details empty">Mulk topilmadi yoki sizda kirish huquqi yo‘q.</div>';
    return;
  }

  els.propertyDetails.innerHTML = `
    <div class="property-card">
      <div class="property-grid">
        <article><strong>ID</strong><div>${property.id}</div></article>
        <article><strong>Turi</strong><div>${property.propertyType}</div></article>
        <article><strong>Holati</strong><div>${property.ownerVerified ? "Tasdiqlangan" : "Kutilmoqda"}</div></article>
        <article><strong>Kadastr</strong><div>${property.cadastralNumber}</div></article>
        <article><strong>Maydon</strong><div>${property.areaSqM} m²</div></article>
        <article><strong>Egasi</strong><div class="mono">${property.currentOwner}</div></article>
      </div>
      <div><strong>Manzil</strong><div>${property.physicalAddress}</div></div>
      <div><strong>Metadata URI</strong><div>${property.metadataURI || "Kiritilmagan"}</div></div>
      <div>
        <strong>Kirish huquqiga ega hisoblar</strong>
        <div>${(property.accessList || []).map((item) => `<span class="tag">${shortAddress(item)}</span>`).join(" ") || "Yo‘q"}</div>
      </div>
      <div>
        <strong>Hujjatlar</strong>
        <div class="timeline">
          ${
            documents.length
              ? documents.map((doc) => `
                <article class="doc-card">
                  <div><strong>${doc.name}</strong></div>
                  <div>${doc.documentURI}</div>
                  <div class="mono">${doc.documentHash}</div>
                  <div>Yuklagan: ${shortAddress(doc.uploadedBy)} | ${formatDate(doc.uploadedAt)}</div>
                </article>
              `).join("")
              : "<div>Hujjatlar hali yuklanmagan.</div>"
          }
        </div>
      </div>
      <div>
        <strong>To‘liq tarix</strong>
        <div class="timeline">
          ${history.map((item) => `
            <article class="timeline-item">
              <header>
                <span class="tag ${item.action.includes("REJECTED") ? "warn" : ""}">${item.action}</span>
                <span>${formatDate(item.timestamp)}</span>
              </header>
              <div><strong>Actor:</strong> <span class="mono">${item.actor}</span></div>
              <div><strong>From:</strong> <span class="mono">${item.fromOwner}</span></div>
              <div><strong>To:</strong> <span class="mono">${item.toOwner}</span></div>
              <div><strong>Price:</strong> ${item.price}</div>
              <div><strong>Note:</strong> ${item.note}</div>
            </article>
          `).join("")}
        </div>
      </div>
    </div>
  `;
}

function addHistory(propertyId, entry) {
  if (!state.demo.history[propertyId]) state.demo.history[propertyId] = [];
  state.demo.history[propertyId].push(entry);
}

function getDemoProperty(propertyId) {
  return state.demo.properties.find((item) => item.id === Number(propertyId));
}

async function lookupProperty(propertyId) {
  if (state.mode === "chain") {
    try {
      const [property, documents, history] = await Promise.all([
        state.contract.getProperty(propertyId),
        state.contract.getPropertyDocuments(propertyId),
        state.contract.getPropertyHistory(propertyId)
      ]);
      renderPropertyDetails(
        {
          id: Number(property.id),
          propertyType: toPropertyTypeLabel(property.propertyType),
          cadastralNumber: property.cadastralNumber,
          physicalAddress: property.physicalAddress,
          areaSqM: Number(property.areaSqM),
          currentOwner: property.currentOwner,
          ownerVerified: property.ownerVerified,
          metadataURI: property.metadataURI,
          accessList: []
        },
        documents.map((doc) => ({
          name: doc.name,
          documentURI: doc.documentURI,
          documentHash: doc.documentHash,
          uploadedBy: doc.uploadedBy,
          uploadedAt: Number(doc.uploadedAt) * 1000
        })),
        history.map((item) => ({
          action: item.action,
          actor: item.actor,
          fromOwner: item.fromOwner,
          toOwner: item.toOwner,
          price: Number(item.price),
          note: item.note,
          timestamp: Number(item.timestamp) * 1000
        }))
      );
    } catch (error) {
      alert(error.shortMessage || error.message);
    }
    return;
  }

  renderPropertyDetails(
    getDemoProperty(propertyId),
    state.demo.documents[propertyId] || [],
    state.demo.history[propertyId] || []
  );
}

async function connectWallet() {
  if (!window.ethereum || !window.ethers) {
    showNotice("MetaMask yoki ethers kutubxonasi topilmadi.", "error");
    return;
  }
  state.provider = new window.ethers.BrowserProvider(window.ethereum);
  await state.provider.send("eth_requestAccounts", []);
  state.signer = await state.provider.getSigner();
  state.account = await state.signer.getAddress();
  updateModeUi();
  showNotice(`Wallet ulandi: ${shortAddress(state.account)}`, "success");
}

async function activateChainMode() {
  const contractAddress = els.contractAddressInput.value.trim();
  if (!isLikelyAddress(contractAddress)) throw new Error("Contract address noto'g'ri.");
  if (!state.signer) await connectWallet();
  state.contract = new window.ethers.Contract(contractAddress, CONTRACT_ABI, state.signer);
  state.mode = "chain";
  updateModeUi();
  showNotice("On-chain rejim yoqildi.", "success");
}

function bindForms() {
  els.registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const payload = Object.fromEntries(new FormData(event.currentTarget).entries());
    await runAction(async () => {
      if (!payload.cadastralNumber.trim() || !payload.physicalAddress.trim()) {
        throw new Error("Kadastr raqami va manzilni kiriting.");
      }
      if (Number(payload.areaSqM) <= 0) throw new Error("Maydon musbat son bo'lishi kerak.");
      if (state.mode === "chain") {
        await state.contract.registerProperty(
          toPropertyTypeIndex(payload.propertyType),
          payload.cadastralNumber,
          payload.physicalAddress,
          payload.areaSqM,
          payload.metadataURI
        );
        return;
      }

      const account = state.account ?? "0x1111111111111111111111111111111111111111";
      const id = state.demo.nextId++;
      state.demo.properties.unshift({
        id,
        propertyType: payload.propertyType,
        cadastralNumber: payload.cadastralNumber.trim(),
        physicalAddress: payload.physicalAddress.trim(),
        areaSqM: Number(payload.areaSqM),
        currentOwner: account,
        ownerVerified: false,
        metadataURI: payload.metadataURI.trim(),
        createdAt: Date.now(),
        updatedAt: Date.now(),
        accessList: [account]
      });
      state.demo.documents[id] = [];
      addHistory(id, {
        action: "REGISTERED",
        actor: account,
        fromOwner: zeroAddress(),
        toOwner: account,
        price: 0,
        note: "Mulk muvaffaqiyatli ro'yxatdan o'tdi",
        timestamp: Date.now()
      });
      persistDemoState();
      calculateStats();
      renderActivityFeed();
      refreshActiveProperty(id);
      event.currentTarget.reset();
    }, "Mulk muvaffaqiyatli saqlandi.");
  });

  els.verifyForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const payload = Object.fromEntries(new FormData(event.currentTarget).entries());
    const approved = payload.approved === "true";
    await runAction(async () => {
      const propertyId = requirePositiveId(payload.propertyId);
      const property = getDemoProperty(propertyId);
      if (state.mode === "chain") {
        await state.contract.verifyOwner(propertyId, approved, payload.note);
        return;
      }
      if (!property) throw new Error("Property topilmadi.");
      property.ownerVerified = approved;
      property.updatedAt = Date.now();
      addHistory(propertyId, {
        action: approved ? "OWNER_VERIFIED" : "OWNER_REJECTED",
        actor: state.account ?? "0x2222222222222222222222222222222222222222",
        fromOwner: property.currentOwner,
        toOwner: property.currentOwner,
        price: 0,
        note: payload.note.trim(),
        timestamp: Date.now()
      });
      persistDemoState();
      calculateStats();
      renderActivityFeed();
      refreshActiveProperty(propertyId);
      event.currentTarget.reset();
    }, "Verifikatsiya bajarildi.");
  });

  els.transferForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const payload = Object.fromEntries(new FormData(event.currentTarget).entries());
    await runAction(async () => {
      const propertyId = requirePositiveId(payload.propertyId);
      const property = getDemoProperty(propertyId);
      if (!isLikelyAddress(payload.newOwner)) throw new Error("Yangi owner address noto'g'ri.");
      if (Number(payload.salePrice) < 0) throw new Error("Narx manfiy bo'lmasligi kerak.");
      if (state.mode === "chain") {
        await state.contract.transferProperty(propertyId, payload.newOwner, payload.salePrice, payload.note);
        return;
      }
      if (!property) throw new Error("Property topilmadi.");
      const previousOwner = property.currentOwner;
      property.currentOwner = payload.newOwner;
      property.ownerVerified = false;
      property.updatedAt = Date.now();
      property.accessList = Array.from(new Set([...(property.accessList || []), payload.newOwner]));
      addHistory(propertyId, {
        action: "TRANSFERRED",
        actor: state.account ?? previousOwner,
        fromOwner: previousOwner,
        toOwner: payload.newOwner,
        price: Number(payload.salePrice),
        note: payload.note.trim(),
        timestamp: Date.now()
      });
      persistDemoState();
      calculateStats();
      renderActivityFeed();
      refreshActiveProperty(propertyId);
      event.currentTarget.reset();
    }, "Mulk boshqa egaga o'tkazildi.");
  });

  els.documentForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const payload = Object.fromEntries(new FormData(event.currentTarget).entries());
    await runAction(async () => {
      const propertyId = requirePositiveId(payload.propertyId);
      const property = getDemoProperty(propertyId);
      if (!payload.name.trim() || !payload.documentURI.trim()) throw new Error("Hujjat nomi va URI kiriting.");
      if (!isValidHash(payload.documentHash)) throw new Error("Document hash 32-byte hex bo'lishi kerak.");
      if (state.mode === "chain") {
        await state.contract.addDocument(propertyId, payload.name, payload.documentURI, payload.documentHash);
        return;
      }
      if (!property) throw new Error("Property topilmadi.");
      if (!state.demo.documents[propertyId]) state.demo.documents[propertyId] = [];
      state.demo.documents[propertyId].push({
        name: payload.name.trim(),
        documentURI: payload.documentURI.trim(),
        documentHash: payload.documentHash.trim(),
        uploadedBy: state.account ?? "0x3333333333333333333333333333333333333333",
        uploadedAt: Date.now()
      });
      addHistory(propertyId, {
        action: "DOCUMENT_ADDED",
        actor: state.account ?? "0x3333333333333333333333333333333333333333",
        fromOwner: property.currentOwner,
        toOwner: property.currentOwner,
        price: 0,
        note: payload.name.trim(),
        timestamp: Date.now()
      });
      persistDemoState();
      calculateStats();
      renderActivityFeed();
      refreshActiveProperty(propertyId);
      event.currentTarget.reset();
    }, "Hujjat muvaffaqiyatli qo'shildi.");
  });

  els.accessForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const payload = Object.fromEntries(new FormData(event.currentTarget).entries());
    await runAction(async () => {
      const propertyId = requirePositiveId(payload.propertyId);
      const property = getDemoProperty(propertyId);
      if (!isLikelyAddress(payload.account)) throw new Error("Account address noto'g'ri.");
      if (state.mode === "chain") {
        if (payload.permissionAction === "grant") {
          await state.contract.grantAccess(propertyId, payload.account);
        } else {
          await state.contract.revokeAccess(propertyId, payload.account);
        }
        return;
      }
      if (!property) throw new Error("Property topilmadi.");
      const list = new Set(property.accessList || []);
      if (payload.permissionAction === "grant") list.add(payload.account);
      if (payload.permissionAction === "revoke") list.delete(payload.account);
      property.accessList = Array.from(list);
      addHistory(propertyId, {
        action: payload.permissionAction === "grant" ? "ACCESS_GRANTED" : "ACCESS_REVOKED",
        actor: state.account ?? property.currentOwner,
        fromOwner: property.currentOwner,
        toOwner: property.currentOwner,
        price: 0,
        note: payload.account,
        timestamp: Date.now()
      });
      persistDemoState();
      renderActivityFeed();
      refreshActiveProperty(propertyId);
      event.currentTarget.reset();
    }, "Kirish huquqi yangilandi.");
  });

  els.lookupForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    await runAction(async () => {
      const propertyId = requirePositiveId(new FormData(event.currentTarget).get("propertyId"));
      refreshActiveProperty(propertyId);
    });
  });
}

function init() {
  if (!localStorage.getItem("realestate-chain-demo")) {
    persistDemoState();
  }
  updateModeUi();
  calculateStats();
  renderActivityFeed();
  bindForms();
  els.connectWalletBtn.addEventListener("click", () => runAction(connectWallet));
  els.activateChainBtn.addEventListener("click", () => runAction(activateChainMode));
  els.resetDemoBtn.addEventListener("click", resetDemoState);
  showNotice("Demo rejim tayyor. Formalarni to'ldirib test qiling.");
  lookupProperty(1);
}

init();
