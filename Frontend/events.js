/* =========================================================
   OUR GENDER LENS — EVENTS PAGE
   Backend-connected JavaScript — No Dependencies
========================================================= */


/* =========================================================
   CONFIGURATION
========================================================= */

const EVENTS_API_URL = "http://127.0.0.1:5000/api/events";


/* =========================================================
   EVENT DATA
========================================================= */

let events = [];
let pastEvents = [];


/* =========================================================
   DOM ELEMENTS
========================================================= */

const siteHeader = document.getElementById("siteHeader");
const menuToggle = document.getElementById("menuToggle");
const mainNav = document.getElementById("mainNav");

const upcomingEventsContainer =
    document.getElementById("upcomingEvents");

const pastEventsContainer =
    document.getElementById("pastEvents");

const eventFilters =
    document.getElementById("eventFilters");


/* =========================================================
   HEADER SCROLL EFFECT
========================================================= */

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
   MOBILE NAVIGATION
========================================================= */

if (menuToggle && mainNav) {
    menuToggle.addEventListener("click", () => {
        const isOpen = menuToggle.classList.toggle("open");

        mainNav.classList.toggle("open", isOpen);

        menuToggle.setAttribute(
            "aria-expanded",
            isOpen.toString()
        );

        document.body.style.overflow =
            isOpen ? "hidden" : "";
    });

    const navLinks = mainNav.querySelectorAll("a");

    navLinks.forEach(link => {
        link.addEventListener("click", () => {
            menuToggle.classList.remove("open");
            mainNav.classList.remove("open");

            menuToggle.setAttribute(
                "aria-expanded",
                "false"
            );

            document.body.style.overflow = "";
        });
    });
}


/* =========================================================
   DATE HELPERS
========================================================= */

function parseEventDate(dateValue) {
    if (!dateValue) return null;

    const parsed = new Date(dateValue);

    if (Number.isNaN(parsed.getTime())) {
        return null;
    }

    return parsed;
}


function formatEventDate(dateValue) {
    const date = parseEventDate(dateValue);

    if (!date) {
        return {
            day: "",
            month: "",
            year: ""
        };
    }

    return {
        day: String(date.getDate()),
        month: date.toLocaleDateString("en-GB", {
            month: "short"
        }),
        year: String(date.getFullYear())
    };
}


function formatFullEventDate(dateValue) {
    const date = parseEventDate(dateValue);

    if (!date) {
        return "Date to be announced";
    }

    return date.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric"
    });
}


function formatEventTime(dateValue) {
    const date = parseEventDate(dateValue);

    if (!date || !dateValue.includes("T")) {
        return "";
    }

    return date.toLocaleTimeString("en-IN", {
        hour: "numeric",
        minute: "2-digit"
    });
}


function escapeHTML(value) {
    return String(value ?? "").replace(
        /[&<>"']/g,
        character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[character]
    );
}


/* =========================================================
   NORMALISE BACKEND EVENT DATA
========================================================= */

function normaliseEvent(record) {
    const rawDate = record.event_date || "";
    const parsedDate = parseEventDate(rawDate);

    return {
        id: record.id,
        title: record.title || "Untitled Event",
        date: formatFullEventDate(rawDate),
        rawDate: rawDate,
        parsedDate: parsedDate,
        time: formatEventTime(rawDate),
        location: record.location || "Location to be announced",
        type: "OGL Event",
        category: "all",
        description: record.description || "",
        eventLink: record.event_link || "",
        imageUrl: record.image_access_url || record.image_url || ""
    };
}


/* =========================================================
   FEATURED EVENT
========================================================= */


function renderFeaturedEvent(event) {
    const featuredSection = document.getElementById("featuredSection");
    const featured = document.querySelector(".featured-event");

    if (!featuredSection || !featured) return;

    // Hide Featured Event when there are no upcoming events
    if (!event) {
        featuredSection.style.display = "none";
        return;
    }

    // Show Featured Event
    featuredSection.style.display = "";

    const dateParts = formatEventDate(event.rawDate);

    const dateLabel = featured.querySelector(".date-label");
    const dateNumber = featured.querySelector(".featured-date strong");
    const dateYear = featured.querySelector(".date-year");
    const eventType = featured.querySelector(".event-type");
    const title = featured.querySelector(".featured-content h2");
    const description = featured.querySelector(".featured-content > p");
    const metaItems = featured.querySelectorAll(".event-meta > span");
    const button = featured.querySelector(".event-button");
    const featuredVisual = featured.querySelector(".featured-visual");

    // Display uploaded event poster
    if (featuredVisual) {
        if (event.imageUrl) {
            featuredVisual.innerHTML = `
                <img
                    class="featured-event-image"
                    src="${escapeHTML(event.imageUrl)}"
                    alt="${escapeHTML(event.title)}"
                >
            `;
        }
    }

    // Update date
    if (dateLabel) {
        dateLabel.textContent = dateParts.month.toUpperCase();
    }

    if (dateNumber) {
        dateNumber.textContent = dateParts.day;
    }

    if (dateYear) {
        dateYear.textContent = dateParts.year;
    }

    // Update event details
    if (eventType) {
        eventType.textContent = "OGL EVENT";
    }

    if (title) {
        title.textContent = event.title;
    }

    if (description) {
        description.textContent = event.description;
    }

    // Update location
    if (metaItems[0]) {
        const locationText = metaItems[0].lastChild;

        if (locationText) {
            locationText.textContent = ` ${event.location}`;
        }
    }

    // Keep event time hidden
    if (metaItems[1]) {
        metaItems[1].style.display = "none";
    }

    // Update Learn More link
    if (button) {
        if (event.eventLink) {
            button.href = event.eventLink;
            button.target = "_blank";
            button.rel = "noopener noreferrer";
        } else {
            button.href = "#upcomingEvents";
            button.removeAttribute("target");
            button.removeAttribute("rel");
        }
    }
}


/* =========================================================
   UPCOMING EVENT CARD
========================================================= */

function createEventCard(event) {
    const card = document.createElement("article");

    card.className = "event-card card-visible";
    card.dataset.category = event.category;

    const dateParts = formatEventDate(event.rawDate);

   card.innerHTML = `
    ${event.imageUrl ? `
        <div class="event-card-image">
            <img
                src="${escapeHTML(event.imageUrl)}"
                alt="${escapeHTML(event.title)}"
                loading="lazy"
                onerror="this.parentElement.style.display='none';"
            >
        </div>
    ` : ""}

    <div class="card-top">
        <span class="card-date">
            ${escapeHTML(dateParts.day)}
            ${escapeHTML(dateParts.month)}
        </span>

        <span class="card-category">
            OGL Event
        </span>
    </div>

    <h3>${escapeHTML(event.title)}</h3>

    <p>${escapeHTML(event.description)}</p>

    <div class="card-footer">
        <span class="card-location">
            ${escapeHTML(event.location)}
            
        </span>

        <span class="card-arrow">&rarr;</span>
    </div>
`;

    if (event.eventLink) {
        card.tabIndex = 0;
        card.setAttribute("role", "link");

        card.addEventListener("click", () => {
            window.open(
                event.eventLink,
                "_blank",
                "noopener,noreferrer"
            );
        });

        card.addEventListener("keydown", eventKey => {
            if (
                eventKey.key === "Enter" ||
                eventKey.key === " "
            ) {
                eventKey.preventDefault();

                window.open(
                    event.eventLink,
                    "_blank",
                    "noopener,noreferrer"
                );
            }
        });
    }

    return card;
}


/* =========================================================
   RENDER UPCOMING EVENTS
========================================================= */

function renderUpcomingEvents(filter = "all") {
    if (!upcomingEventsContainer) return;

    upcomingEventsContainer.innerHTML = "";

    const filteredEvents = filter === "all"
        ? events
        : events.filter(event => event.category === filter);

    if (filteredEvents.length === 0) {
        upcomingEventsContainer.innerHTML = `
            <div class="no-events">
                No events found in this category.
            </div>
        `;

        return;
    }

    filteredEvents.forEach((event, index) => {
        const card = createEventCard(event);

        card.style.animationDelay = `${index * 0.07}s`;

        upcomingEventsContainer.appendChild(card);
    });
}


/* =========================================================
   PAST EVENT
========================================================= */

function createPastEvent(event) {
    const item = document.createElement("article");

    item.className = "past-event";

    item.innerHTML = `
        <div class="past-date">
            ${escapeHTML(event.date)}
        </div>

        <div class="past-content">
            <h3>${escapeHTML(event.title)}</h3>
            <p>${escapeHTML(event.description)}</p>
        </div>

        <div class="past-meta">
            <span>OGL Event</span>
            <span>${escapeHTML(event.location)}</span>
        </div>
    `;

    return item;
}


/* =========================================================
   RENDER PAST EVENTS
========================================================= */

function renderPastEvents() {
    if (!pastEventsContainer) return;

    pastEventsContainer.innerHTML = "";

    if (pastEvents.length === 0) {
        pastEventsContainer.innerHTML = `
            <div class="no-events">
                No past events to display.
            </div>
        `;

        return;
    }

    pastEvents.forEach(event => {
        pastEventsContainer.appendChild(
            createPastEvent(event)
        );
    });
}


/* =========================================================
   EVENT FILTERS
========================================================= */

if (eventFilters) {
    const filterButtons =
        eventFilters.querySelectorAll(".filter-button");

    filterButtons.forEach(button => {
        button.addEventListener("click", () => {
            filterButtons.forEach(btn => {
                btn.classList.remove("active");
            });

            button.classList.add("active");

            renderUpcomingEvents(button.dataset.filter);
        });
    });
}


/* =========================================================
   SCROLL REVEAL
========================================================= */

function initializeRevealAnimations() {
    const revealElements =
        document.querySelectorAll(".reveal");

    if (!("IntersectionObserver" in window)) {
        revealElements.forEach(element => {
            element.classList.add("visible");
        });

        return;
    }

    const observer = new IntersectionObserver(
        (entries, observerInstance) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("visible");

                    observerInstance.unobserve(entry.target);
                }
            });
        },
        {
            threshold: 0.12,
            rootMargin: "0px 0px -40px 0px"
        }
    );

    revealElements.forEach(element => {
        observer.observe(element);
    });
}


/* =========================================================
   LOAD EVENTS FROM FLASK
========================================================= */

async function loadEvents() {
    if (upcomingEventsContainer) {
        upcomingEventsContainer.innerHTML = `
            <div class="no-events">Loading events...</div>
        `;
    }

    try {
        const response = await fetch(EVENTS_API_URL);

        if (!response.ok) {
            throw new Error(`Events API returned ${response.status}`);
        }

        const records = await response.json();

        if (!Array.isArray(records)) {
            throw new Error("The Events API did not return a list.");
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const normalisedEvents = records
            .map(normaliseEvent)
            .filter(event => event.parsedDate)
            .sort((a, b) => a.parsedDate - b.parsedDate);

        events = normalisedEvents.filter(event => {
            const eventDay = new Date(event.parsedDate);
            eventDay.setHours(0, 0, 0, 0);

            return eventDay >= today;
        });

        pastEvents = normalisedEvents
            .filter(event => {
                const eventDay = new Date(event.parsedDate);
                eventDay.setHours(0, 0, 0, 0);

                return eventDay < today;
            })
            .reverse();

        renderFeaturedEvent(events[0] || null);
        renderUpcomingEvents();
        renderPastEvents();

        if (events.length === 0 && pastEvents.length === 0) {
            if (upcomingEventsContainer) {
                upcomingEventsContainer.innerHTML = `
                    <div class="no-events">
                        No published events are available yet.
                    </div>
                `;
            }
        }
    } catch (error) {
        console.error("Failed to load OGL events:", error);

        if (upcomingEventsContainer) {
            upcomingEventsContainer.innerHTML = `
                <div class="no-events">
                    Events could not be loaded. Please try again later.
                </div>
            `;
        }

        if (pastEventsContainer) {
            pastEventsContainer.innerHTML = `
                <div class="no-events">
                    Past events could not be loaded.
                </div>
            `;
        }
    }
}


/* =========================================================
   INITIALIZE
========================================================= */

document.addEventListener("DOMContentLoaded", async () => {
    initializeRevealAnimations();
    await loadEvents();
});
