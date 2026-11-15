
/* =========================================================
   OUR GENDER LENS
   COLLABORATIONS PAGE
   ========================================================= */


/* =========================================================
   API CONFIGURATION
   ========================================================= */

const API_BASE_URL = "http://127.0.0.1:5000/api";
const COLLABORATIONS_API = `${API_BASE_URL}/collaborations`;


/* =========================================================
   HEADER SCROLL EFFECT
   ========================================================= */

const siteHeader = document.getElementById("siteHeader");

function handleHeaderScroll() {
    if (!siteHeader) return;

    if (window.scrollY > 30) {
        siteHeader.classList.add("scrolled");
    } else {
        siteHeader.classList.remove("scrolled");
    }
}

window.addEventListener("scroll", handleHeaderScroll);
handleHeaderScroll();


/* =========================================================
   MOBILE MENU
   ========================================================= */

const mobileMenuToggle =
    document.getElementById("mobileMenuToggle");

const mobileNav =
    document.getElementById("mobileNav");

if (mobileMenuToggle && mobileNav) {

    mobileMenuToggle.addEventListener("click", () => {

        const isOpen =
            mobileMenuToggle.classList.toggle("active");

        mobileNav.classList.toggle("active");

        mobileMenuToggle.setAttribute(
            "aria-expanded",
            isOpen
        );

        mobileMenuToggle.setAttribute(
            "aria-label",
            isOpen
                ? "Close navigation menu"
                : "Open navigation menu"
        );

    });

    const mobileLinks = mobileNav.querySelectorAll("a");

    mobileLinks.forEach(link => {

        link.addEventListener("click", () => {

            mobileMenuToggle.classList.remove("active");
            mobileNav.classList.remove("active");

            mobileMenuToggle.setAttribute(
                "aria-expanded",
                "false"
            );

            mobileMenuToggle.setAttribute(
                "aria-label",
                "Open navigation menu"
            );

        });

    });

}


/* =========================================================
   SCROLL REVEAL ANIMATIONS
   ========================================================= */

const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
);

const revealObserver = new IntersectionObserver(
    (entries, observer) => {

        entries.forEach(entry => {

            if (!entry.isIntersecting) {
                return;
            }

            entry.target.classList.add("revealed");
            observer.unobserve(entry.target);

        });

    },
    {
        threshold: 0.12,
        rootMargin: "0px 0px -40px 0px"
    }
);

function observeRevealElements(container = document) {

    const elements = container.querySelectorAll(
        ".reveal:not(.revealed)"
    );

    elements.forEach(element => {

        if (prefersReducedMotion.matches) {
            element.classList.add("revealed");
        } else {
            revealObserver.observe(element);
        }

    });

}

observeRevealElements();


/* =========================================================
   COLLABORATION ELEMENTS
   ========================================================= */

const collaborationList =
    document.querySelector(".collaboration-list");


/* =========================================================
   CREATE COLLABORATION CARD
   ========================================================= */

function createCollaborationCard(collaboration, index) {

    const article = document.createElement("article");

    article.className = "collaboration-item reveal";

    if (index > 0) {
        article.classList.add(
            `reveal-delay-${Math.min(index, 3)}`
        );
    }

    const organisationName =
        collaboration.organisation_name || "Untitled Collaboration";

    const description =
        collaboration.description || "No description available.";

    const imageUrl =
        collaboration.image_access_url || "";

    let year = "";

    if (collaboration.created_at) {

        const date = new Date(collaboration.created_at);

        if (!Number.isNaN(date.getTime())) {
            year = date.getFullYear();
        }

    }

    /* Organisation details column */

    const yearColumn = document.createElement("div");
    yearColumn.className = "collab-year";

    if (imageUrl) {

        const image = document.createElement("img");

        image.className = "collab-image";
        image.src = imageUrl;
        image.alt = `${organisationName} logo`;
        image.loading = "lazy";

        image.onerror = () => {
            image.remove();
        };

        yearColumn.appendChild(image);

    }

    const yearText = document.createElement("span");
    yearText.textContent = year || "—";

    const categoryText = document.createElement("small");
    categoryText.textContent = "COLLABORATION";

    yearColumn.appendChild(yearText);
    yearColumn.appendChild(categoryText);


    /* Collaboration information column */

    const infoColumn = document.createElement("div");
    infoColumn.className = "collab-info";

    const heading = document.createElement("h3");
    heading.textContent = organisationName;

    const paragraph = document.createElement("p");
    paragraph.textContent = description;

    infoColumn.appendChild(heading);
    infoColumn.appendChild(paragraph);


    /* View button */

    const actionColumn = document.createElement("div");
    actionColumn.className = "collab-action";

    const viewButton = document.createElement("button");

    viewButton.className = "view-collab";
    viewButton.type = "button";

    viewButton.dataset.title = organisationName;
    viewButton.dataset.description = description;

    viewButton.appendChild(
        document.createTextNode("View ")
    );

    const arrow = document.createElement("span");
    arrow.textContent = "→";

    viewButton.appendChild(arrow);
    actionColumn.appendChild(viewButton);


    article.appendChild(yearColumn);
    article.appendChild(infoColumn);
    article.appendChild(actionColumn);

    return article;

}


/* =========================================================
   LOAD COLLABORATIONS FROM BACKEND
   ========================================================= */

async function loadCollaborations() {

    if (!collaborationList) {
        console.error(
            "Collaboration list container was not found."
        );
        return;
    }

    collaborationList.textContent = "Loading collaborations...";

    try {

        const response = await fetch(COLLABORATIONS_API);

        if (!response.ok) {
            throw new Error(
                `API request failed with status ${response.status}`
            );
        }

        const result = await response.json();

        // Supports both an array and a single returned record.
        const collaborations = Array.isArray(result)
            ? result
            : result
                ? [result]
                : [];

        collaborationList.replaceChildren();

        if (collaborations.length === 0) {

            const message = document.createElement("p");

            message.className = "collab-empty-state";
            message.textContent =
                "No collaborations have been published yet.";

            collaborationList.appendChild(message);
            return;

        }

        collaborations.forEach((collaboration, index) => {

            const card = createCollaborationCard(
                collaboration,
                index
            );

            collaborationList.appendChild(card);

        });

        observeRevealElements(collaborationList);

    } catch (error) {

        console.error(
            "Error loading collaborations:",
            error
        );

        collaborationList.replaceChildren();

        const message = document.createElement("p");

        message.className = "collab-empty-state";
        message.textContent =
            "Unable to load collaborations right now. Please try again later.";

        collaborationList.appendChild(message);

    }

}


/* =========================================================
   COLLABORATION MODAL
   ========================================================= */

const modal =
    document.getElementById("collabModal");

const modalOverlay =
    document.getElementById("modalOverlay");

const modalClose =
    document.getElementById("modalClose");

const modalTitle =
    document.getElementById("modalTitle");

const modalDescription =
    document.getElementById("modalDescription");


function openCollaborationModal(button) {

    if (!modal) return;

    const title =
        button.getAttribute("data-title");

    const description =
        button.getAttribute("data-description");

    if (modalTitle) {
        modalTitle.textContent =
            title || "Collaboration";
    }

    if (modalDescription) {
        modalDescription.textContent =
            description || "Collaboration details.";
    }

    modal.classList.add("active");

    document.body.classList.add("modal-open");

    if (modalClose) {
        modalClose.focus();
    }

}


function closeCollaborationModal() {

    if (!modal) return;

    modal.classList.remove("active");

    document.body.classList.remove("modal-open");

}


/* Event delegation supports dynamically created buttons */

if (collaborationList) {

    collaborationList.addEventListener("click", event => {

        const button = event.target.closest(".view-collab");

        if (!button || !collaborationList.contains(button)) {
            return;
        }

        openCollaborationModal(button);

    });

}


if (modalClose) {

    modalClose.addEventListener(
        "click",
        closeCollaborationModal
    );

}

if (modalOverlay) {

    modalOverlay.addEventListener(
        "click",
        closeCollaborationModal
    );

}


/* =========================================================
   ESCAPE KEY
   ========================================================= */

document.addEventListener("keydown", event => {

    if (event.key === "Escape") {
        closeCollaborationModal();
    }

});


/* =========================================================
   SMOOTH INTERNAL LINKS
   ========================================================= */

const internalLinks =
    document.querySelectorAll('a[href^="#"]');

internalLinks.forEach(link => {

    link.addEventListener("click", event => {

        const targetId =
            link.getAttribute("href");

        if (!targetId || targetId === "#") {
            return;
        }

        const target =
            document.querySelector(targetId);

        if (!target) {
            return;
        }

        event.preventDefault();

        target.scrollIntoView({
            behavior: prefersReducedMotion.matches
                ? "auto"
                : "smooth",
            block: "start"
        });

    });

});


/* =========================================================
   REDUCE MOTION ACCESSIBILITY
   ========================================================= */

if (prefersReducedMotion.matches) {

    document.documentElement.style.scrollBehavior = "auto";

}


/* =========================================================
   INITIALISE COLLABORATIONS
   ========================================================= */

loadCollaborations();
