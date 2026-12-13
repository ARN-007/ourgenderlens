/* =========================================================
   OGL RESOURCES PAGE
   BACKEND CONNECTED
   ========================================================= */


/* =========================================================
   CONFIGURATION
   ========================================================= */

const API_URL =
    "https://ishhki-foundation-backend.onrender.com/api/resources";

/* =========================================================
   RESOURCE DATA
   ========================================================= */

let resources = [];


/* =========================================================
   DOM ELEMENTS
   ========================================================= */

const resourceGrid =
    document.getElementById("resourceGrid");

const resourceSearch =
    document.getElementById("resourceSearch");

const authorFilter =
    document.getElementById("authorFilter");

const dateFromFilter =
    document.getElementById("dateFromFilter");

const dateToFilter =
    document.getElementById("dateToFilter");

const clearSearch =
    document.getElementById("clearSearch");

const filterButtons =
    document.querySelectorAll(".filter-button");

const resultsCount =
    document.getElementById("resultsCount");

const emptyState =
    document.getElementById("emptyState");

const resetFilters =
    document.getElementById("resetFilters");

const resourceModal =
    document.getElementById("resourceModal");

const modalOverlay =
    document.getElementById("modalOverlay");

const modalClose =
    document.getElementById("modalClose");

const modalTitle =
    document.getElementById("modalTitle");

const modalCategory =
    document.getElementById("modalCategory");

const modalDate =
    document.getElementById("modalDate");

const modalAuthor =
    document.getElementById("modalAuthor");

const modalBody =
    document.getElementById("modalBody");

const modalContainer =
    document.querySelector(".modal-container");

const modalDescription =
    document.getElementById("modalDescription");


    /* =========================================================
   FLIPBOOK ELEMENTS
   ========================================================= */

const flipbookViewer =
    document.getElementById("flipbookViewer");

const flipbookLoading =
    document.getElementById("flipbookLoading");

const flipbookError =
    document.getElementById("flipbookError");

const flipbookOpenOriginal =
    document.getElementById("flipbookOpenOriginal");

const flipbookStage =
    document.getElementById("flipbookStage");

const flipbookPages =
    document.getElementById("flipbookPages");


/* PDF READER TOOLBAR ELEMENTS */

const pdfToolbar =
    document.getElementById("pdfToolbar");

const pdfZoomOut =
    document.getElementById("pdfZoomOut");

const pdfZoomIn =
    document.getElementById("pdfZoomIn");

const pdfZoomLevel =
    document.getElementById("pdfZoomLevel");

const pdfFitWidth =
    document.getElementById("pdfFitWidth");

const pdfPageCounter =
    document.getElementById("pdfPageCounter");

const pdfFullscreen =
    document.getElementById("pdfFullscreen");


const flipbookControls =
    document.getElementById("flipbookControls");

const flipbookPrevious =
    document.getElementById("flipbookPrevious");

const flipbookNext =
    document.getElementById("flipbookNext");

const flipbookPageNumber =
    document.getElementById("flipbookPageNumber");

/* Track the active flipbook and loading request. */

let activePageFlip = null;
let flipbookRenderToken = 0;


/* PDF READER SETTINGS */

let pdfZoom = 1;
let pdfTotalPages = 0;
let pdfCurrentPage = 1;
let pdfPageRenderData = [];
let activePdfDocument = null;

/* Configure the PDF.js worker. */

if (window.pdfjsLib) {
    pdfjsLib.GlobalWorkerOptions.workerSrc =
        "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
}


/* =========================================================
   RESET FLIPBOOK VIEWER
   ========================================================= */

function resetFlipbookViewer() {
    /* Invalidate any document that is still loading. */
    flipbookRenderToken++;

    /* Destroy the previous page-turn instance. */
    if (activePageFlip) {
        try {
            activePageFlip.destroy();
        } catch (error) {
            console.warn(
                "Could not destroy the previous flipbook:",
                error
            );
        }

        activePageFlip = null;
    }

    /* Clear the previous document's pages. */
    flipbookPages.replaceChildren();

    /* Reset the viewer's visibility. */
    flipbookViewer.hidden = true;
    flipbookLoading.hidden = false;
    flipbookError.hidden = true;
    flipbookStage.hidden = true;
    flipbookControls.hidden = true;

    /* Reset navigation controls. */
    flipbookPageNumber.textContent = "Page 1";
    flipbookPrevious.disabled = true;
    flipbookNext.disabled = true;

    /* Clear the fallback PDF link. */
    flipbookOpenOriginal.removeAttribute("href");
}


/* =========================================================
   RENDER PDF PAGE AT CURRENT ZOOM
   ========================================================= */


/* =========================================================
   RENDER PDF PAGE AT CURRENT ZOOM
   ========================================================= */

async function renderPdfPage(pageData) {

    const viewport = pageData.pdfPage.getViewport({
        scale: pageData.baseScale * pdfZoom
    });

    const canvas = pageData.canvas;
    const context = canvas.getContext("2d");

    if (!context) {
        throw new Error("Could not render this PDF page.");
    }

    const pixelRatio = Math.min(
        window.devicePixelRatio || 1,
        2
    );

    if (pageData.renderTask) {

        const previousRenderTask = pageData.renderTask;

        previousRenderTask.cancel();

        try {
            await previousRenderTask.promise;
        } catch (error) {

            if (
                error.name !== "RenderingCancelledException"
            ) {
                throw error;
            }

        }

        if (pageData.renderTask === previousRenderTask) {
            pageData.renderTask = null;
        }

    }

    canvas.width = Math.ceil(
        viewport.width * pixelRatio
    );

    canvas.height = Math.ceil(
        viewport.height * pixelRatio
    );

    canvas.style.width = `${viewport.width}px`;
    canvas.style.height = `${viewport.height}px`;

    const renderTask = pageData.pdfPage.render({
        canvasContext: context,
        viewport,
        transform: pixelRatio !== 1
            ? [
                pixelRatio, 0,
                0, pixelRatio,
                0, 0
            ]
            : null
    });

    pageData.renderTask = renderTask;

    try {

        await renderTask.promise;

    } catch (error) {

        if (error.name !== "RenderingCancelledException") {
            throw error;
        }

    } finally {

        if (pageData.renderTask === renderTask) {
            pageData.renderTask = null;
        }

    }

}


/* =========================================================
   UPDATE PDF ZOOM
   ========================================================= */

async function updatePdfZoom(nextZoom) {

    if (!pdfPageRenderData.length) {
        return;
    }

    pdfZoom = Math.max(
        0.5,
        Math.min(2.5, nextZoom)
    );

    pdfZoomLevel.textContent =
        `${Math.round(pdfZoom * 100)}%`;

    pdfZoomOut.disabled = true;
    pdfZoomIn.disabled = true;

    try {

        for (const pageData of pdfPageRenderData) {
            await renderPdfPage(pageData);
        }

    } finally {

        pdfZoomOut.disabled = pdfZoom <= 0.5;
        pdfZoomIn.disabled = pdfZoom >= 2.5;

    }

}


/* =========================================================
   ZOOM BUTTON CONTROLS
   ========================================================= */

pdfZoomIn.addEventListener("click", () => {
    updatePdfZoom(pdfZoom + 0.1);
});

pdfZoomOut.addEventListener("click", () => {
    updatePdfZoom(pdfZoom - 0.1);
});


/* Fit PDF pages to the available reader width. */

pdfFitWidth.addEventListener("click", () => {

    if (!pdfPageRenderData.length) {
        return;
    }

    const availableWidth = Math.max(
        280,
        flipbookStage.clientWidth - 32
    );

    let fitZoom = Infinity;

    pdfPageRenderData.forEach(pageData => {

        const originalWidth =
            pageData.pdfPage.getViewport({
                scale: 1
            }).width;

        const requiredZoom =
            availableWidth /
            (originalWidth * pageData.baseScale);

        fitZoom = Math.min(
            fitZoom,
            requiredZoom
        );

    });

    updatePdfZoom(fitZoom);

});


/* =========================================================
   PDF FULLSCREEN CONTROL
   ========================================================= */

pdfFullscreen.addEventListener("click", async () => {

    try {

        if (document.fullscreenElement) {

            await document.exitFullscreen();

        } else {

            await modalContainer.requestFullscreen();

        }

    } catch (error) {

        console.error(
            "Fullscreen mode could not be activated:",
            error
        );

    }

});

/* Update the fullscreen button and handle fullscreen exit animation. */

let wasPdfFullscreen = false;

document.addEventListener("fullscreenchange", () => {

    const isFullscreen =
        document.fullscreenElement === modalContainer;

    if (isFullscreen) {

        modalContainer.classList.remove("pdf-fullscreen-exit");

    } else if (wasPdfFullscreen) {

        modalContainer.classList.add("pdf-fullscreen-exit");

        window.setTimeout(() => {
            modalContainer.classList.remove("pdf-fullscreen-exit");
        }, 380);

    }

    wasPdfFullscreen = isFullscreen;

    pdfFullscreen.textContent =
        isFullscreen ? "Exit fullscreen" : "Fullscreen";

    pdfFullscreen.title =
        isFullscreen ? "Exit fullscreen" : "Enter fullscreen";

    pdfFullscreen.setAttribute(
        "aria-label",
        isFullscreen ? "Exit fullscreen" : "Enter fullscreen"
    );

});

const modalReadingTime =
    document.getElementById("modalReadingTime");

const modalAction =
    document.getElementById("modalAction");

const menuToggle =
    document.getElementById("menuToggle");

const mobileNav =
    document.getElementById("mobileNav");


/* =========================================================
   FEATURED RESOURCE ELEMENTS
   ========================================================= */

const featuredResource =
    document.querySelector(".featured-resource");

const featuredType =
    document.querySelector(
        ".featured-resource .resource-type"
    );

const featuredDate =
    document.querySelector(
        ".featured-resource .resource-date"
    );

const featuredTitle =
    document.querySelector(
        ".featured-resource .featured-content h2"
    );

const featuredDescription =
    document.querySelector(
        ".featured-resource .featured-content > p"
    );

const featuredReadingTime =
    document.querySelector(
        ".featured-resource .reading-time"
    );

const featuredButton =
    document.querySelector(
        ".featured-resource .read-resource"
    );


/* =========================================================
   STATE
   ========================================================= */

let currentFilter = "all";

let currentSearch = "";

let currentAuthor = "";

let currentDateFrom = "";

let currentDateTo = "";

let featuredResourceData = null;


/* =========================================================
   HELPER FUNCTIONS
   ========================================================= */

function getCategoryLabel(type) {

    const labels = {

        policy: "POLICY BRIEF",

        explainer: "EXPLAINER",

        blog: "BLOG"

    };

    return labels[type] || "RESOURCE";

}


/* =========================================================
   DATE FORMATTER
   ========================================================= */

function formatDate(dateString) {

    if (!dateString) {
        return "";
    }

    const date = new Date(dateString);

    if (isNaN(date.getTime())) {
        return dateString;
    }

    return date.toLocaleDateString(
        "en-IN",
        {
            day: "numeric",
            month: "long",
            year: "numeric"
        }
    );

}


function populateAuthorFilter() {

    const authors = [
        ...new Set(
            resources
                .map(resource => (resource.author || "").trim())
                .filter(Boolean)
        )
    ].sort((a, b) => a.localeCompare(b));

    authorFilter.innerHTML = '<option value="">All Authors</option>';

    authors.forEach(author => {

        const option = document.createElement("option");

        option.value = author;
        option.textContent = author;

        authorFilter.appendChild(option);

    });

}


/* =========================================================
   GET READING TIME
   ========================================================= */

function getReadingTime(resource) {

    /*
     * Reading time is not currently stored
     * in the database.
     *
     * Keep the existing OGL wording.
     */

    return "Resource";

}


/* =========================================================
   UPDATE FEATURED RESOURCE
   ========================================================= */

function updateFeaturedResource() {

    /*
     * No published resources
     */

    if (
        !resources ||
        resources.length === 0
    ) {

        featuredResourceData = null;

        return;

    }


    /*
     * Use the most recently published resource
     * as the featured resource.
     */

    const sortedResources =
        [...resources].sort(
            (a, b) => {

                const dateA =
                    new Date(
                        a.publication_date || 0
                    ).getTime();

                const dateB =
                    new Date(
                        b.publication_date || 0
                    ).getTime();

                return dateB - dateA;

            }
        );


    featuredResourceData =
        sortedResources[0];


    const resource =
        featuredResourceData;


    /*
     * Update featured content
     */

    if (featuredType) {

        featuredType.textContent =
            resource.categoryLabel;

    }


    if (featuredDate) {

        featuredDate.textContent =
            resource.date;

    }


    if (featuredTitle) {

        featuredTitle.textContent =
            resource.title;

    }


    if (featuredDescription) {

        featuredDescription.textContent =
            resource.description ||
            "Explore this resource from Our Gender Lens.";

    }


    if (featuredReadingTime) {

        featuredReadingTime.textContent =
            getReadingTime(resource);

    }


    /*
     * Update featured button
     */

    if (featuredButton) {

        featuredButton.innerHTML =
            `
                Read resource
                <span>→</span>
            `;

        featuredButton.disabled = false;

    }

}


/* =========================================================
   LOAD RESOURCES FROM BACKEND
   ========================================================= */


async function loadResources() {

    try {

        /*
         * Show loading state
         */

        resourceGrid.innerHTML = "";

        emptyState.hidden = true;

        resultsCount.textContent =
            "Loading resources...";


        /*
         * Fetch resources
         */

        const response =
            await fetch(API_URL);


        if (!response.ok) {

            throw new Error(
                `HTTP error: ${response.status}`
            );

        }


        const data =
            await response.json();


        /*
         * Only show published resources
         */

        resources =
            data
                .filter(
                    resource =>
                        resource.status === "published"
                )
                .map(
                    resource => {

                        return {

                            ...resource,

                            category:
                                resource.type ||
                                "other",

                            categoryLabel:
                                getCategoryLabel(
                                    resource.type
                                ),

                            date:
                                formatDate(
                                    resource.publication_date
                                ),

                            readingTime:
                                getReadingTime(
                                    resource
                                ),

                            content:
                                resource.description ||
                                "",

                            /*
                             * file_url
                             * = private Supabase Storage path
                             *
                             * file_access_url
                             * = temporary signed URL
                             * generated by Flask
                             */

                            fileAccessUrl:
                                resource.file_access_url ||
                                ""

                        };

                    }
                );


        console.log(
            "Published resources loaded:",
            resources
        );


        /*
         * Populate author filter
         */

        populateAuthorFilter();


        /*
         * Update the featured resource
         */

        updateFeaturedResource();


        /*
         * Render resource cards
         */

        renderResources();


    } catch (error) {

        console.error(
            "Failed to load resources:",
            error
        );


        resources = [];

        resourceGrid.innerHTML = "";


        /*
         * Show error state
         */

        emptyState.hidden = false;

        resultsCount.textContent =
            "Unable to load resources";


        const emptyTitle =
            emptyState.querySelector("h3");

        const emptyText =
            emptyState.querySelector("p");


        if (emptyTitle) {

            emptyTitle.textContent =
                "Unable to load resources";

        }


        if (emptyText) {

            emptyText.textContent =
                "We couldn't connect to the OGL resources server. Please try again in a moment.";

        }

    }

}


/* =========================================================
   CREATE RESOURCE CARD
   ========================================================= */

function createResourceCard(resource) {

    const card =
        document.createElement("article");


    card.className =
        "resource-card reveal";


    card.dataset.category =
        resource.category;


    card.innerHTML = `

        <div class="card-accent"></div>


        <div class="card-top">

            <span class="card-category">
                ${resource.categoryLabel}
            </span>


            <span class="card-date">
                ${resource.date}
            </span>

        </div>


        <h3>
            ${resource.title}
        </h3>


        <p class="resource-card-description">
            ${resource.description || ""}
        </p>


        <div class="card-footer">

            <span class="card-reading">
                ${resource.readingTime}
            </span>


            <button
                class="card-link"
                type="button"
                data-resource-id="${resource.id}"
            >
                Read more
                <span>→</span>
            </button>

        </div>

    `;


    return card;

}


/* =========================================================
   RENDER RESOURCES
   ========================================================= */

function renderResources() {

    resourceGrid.innerHTML = "";


    const filteredResources =
        resources.filter(
            resource => {

                /*
                 * Category filter
                 */

                const matchesCategory =
                    currentFilter === "all" ||
                    resource.category ===
                        currentFilter;


                /*
                 * Search filter
                 */

                const searchText =
                    currentSearch
                        .toLowerCase()
                        .trim();


                const matchesSearch =
                    !searchText ||

                    (resource.title || "")
                        .toLowerCase()
                        .includes(searchText) ||

                    (resource.description || "")
                        .toLowerCase()
                        .includes(searchText) ||

                    (resource.categoryLabel || "")
                        .toLowerCase()
                        .includes(searchText) ||

                    (resource.author || "")
                        .toLowerCase()
                        .includes(searchText);


                /*
                 * Author filter
                 */

                const matchesAuthor =
                    !currentAuthor ||
                    (resource.author || "").trim() ===
                        currentAuthor;


                /*
                 * Date filters
                 */

                const publicationDate =
                    resource.publication_date
                        ? new Date(resource.publication_date)
                        : null;

                const formattedPublicationDate =
                    publicationDate &&
                    !isNaN(publicationDate.getTime())
                        ? [
                            publicationDate.getFullYear(),
                            String(publicationDate.getMonth() + 1).padStart(2, "0"),
                            String(publicationDate.getDate()).padStart(2, "0")
                        ].join("-")
                        : "";


                const matchesDateFrom =
                    !currentDateFrom ||
                    (
                        formattedPublicationDate &&
                        formattedPublicationDate >= currentDateFrom
                    );


                const matchesDateTo =
                    !currentDateTo ||
                    (
                        formattedPublicationDate &&
                        formattedPublicationDate <= currentDateTo
                    );


                /*
                 * Combined filters
                 */

                return (
                    matchesCategory &&
                    matchesSearch &&
                    matchesAuthor &&
                    matchesDateFrom &&
                    matchesDateTo
                );

            }
        );


    /*
     * EMPTY STATE
     */

    if (
        filteredResources.length === 0
    ) {

        emptyState.hidden = false;

        resultsCount.textContent =
            resources.length === 0
                ? "No published resources"
                : "No resources found";

        return;

    }


    emptyState.hidden = true;


    /*
     * RESULTS COUNT
     */

    resultsCount.textContent =
        `${filteredResources.length} ${
            filteredResources.length === 1
                ? "resource"
                : "resources"
        } found`;


    /*
     * CREATE CARDS
     */

    filteredResources.forEach(
        resource => {

            const card =
                createResourceCard(
                    resource
                );

            resourceGrid.appendChild(
                card
            );

        }
    );


    observeRevealElements();

}



/* =========================================================
   LOAD PDF AS AN INTERACTIVE FLIPBOOK
   ========================================================= */

/* =========================================================
   LOAD PDF IN A SIMPLE READING VIEWER
   ========================================================= */

async function loadFlipbook(fileAccessUrl) {
    resetFlipbookViewer();

    const currentToken = flipbookRenderToken;

    flipbookViewer.hidden = false;
    flipbookLoading.hidden = false;
    flipbookLoading.textContent = "Loading document...";
    flipbookError.hidden = true;
    flipbookStage.hidden = true;
    flipbookControls.hidden = true;

    try {
        if (!window.pdfjsLib) {
            throw new Error("The PDF viewer library did not load.");
        }

        if (!fileAccessUrl) {
            throw new Error("The document URL is missing.");
        }

        const loadingTask = pdfjsLib.getDocument({
            url: fileAccessUrl
        });

        const pdf = await loadingTask.promise;

        if (currentToken !== flipbookRenderToken) {
            return;
        }

        if (pdf.numPages < 1) {
            throw new Error("This PDF contains no pages.");
        }

        /* Initialise PDF reader settings. */

activePdfDocument = pdf;
pdfTotalPages = pdf.numPages;
pdfCurrentPage = 1;
pdfZoom = 1;
pdfPageRenderData = [];

        /*
         * Use a normal scrollable page layout
         * instead of the animated flipbook.
         */

        flipbookStage.hidden = false;
        flipbookStage.classList.add("simple-pdf-reader");
        flipbookPages.replaceChildren();

        for (
            let pageNumber = 1;
            pageNumber <= pdf.numPages;
            pageNumber++
        ) {
            if (currentToken !== flipbookRenderToken) {
                return;
            }

            flipbookLoading.textContent =
                `Loading page ${pageNumber} of ${pdf.numPages}...`;

            const pdfPage = await pdf.getPage(pageNumber);

            if (currentToken !== flipbookRenderToken) {
                return;
            }

            const originalViewport = pdfPage.getViewport({
                scale: 1
            });

            const availableWidth = Math.max(
                280,
                Math.min(
                    flipbookStage.clientWidth - 32,
                    1000
                )
            );

            const scale = Math.min(
                availableWidth / originalViewport.width,
                1.5
            );

            const viewport = pdfPage.getViewport({
                scale
            });

            const pageContainer = document.createElement("div");

            pageContainer.className = "simple-pdf-page";

            const canvas = document.createElement("canvas");
            const context = canvas.getContext("2d");

            if (!context) {
                throw new Error("Could not render this PDF page.");
            }

            /*
             * Render at a higher pixel density
             * for sharper text on modern displays.
             */

            const pixelRatio = Math.min(
                window.devicePixelRatio || 1,
                2
            );

            canvas.width = Math.ceil(
                viewport.width * pixelRatio
            );

            canvas.height = Math.ceil(
                viewport.height * pixelRatio
            );

            canvas.style.width = `${viewport.width}px`;
            canvas.style.height = `${viewport.height}px`;

            canvas.setAttribute(
                "aria-label",
                `Document page ${pageNumber}`
            );

            pageContainer.appendChild(canvas);
            flipbookPages.appendChild(pageContainer);

           /*
 * Store page information for zooming
 * and render the page using the helper.
 */

const pageData = {
    pdfPage,
    canvas,
    container: pageContainer,
    pageNumber,
    baseScale: scale,
    renderTask: null
};

pdfPageRenderData.push(pageData);

await renderPdfPage(pageData);
        }

        if (currentToken !== flipbookRenderToken) {
            return;
        }
flipbookLoading.hidden = true;
flipbookStage.hidden = false;

/* Show and initialise the PDF reader toolbar. */

pdfToolbar.hidden = false;

pdfZoomLevel.textContent = "100%";

pdfPageCounter.textContent =
    `Page 1 of ${pdfTotalPages}`;

pdfZoomOut.disabled = false;
pdfZoomIn.disabled = false;

        /*
         * Hide page-turn navigation.
         * The reader uses normal scrolling.
         */

        flipbookControls.hidden = true;

        /*
         * Do not expose a direct link to the original PDF.
         */

        flipbookOpenOriginal.removeAttribute("href");

    } catch (error) {
        if (currentToken !== flipbookRenderToken) {
            return;
        }

        console.error("PDF reader loading failed:", error);

        flipbookPages.replaceChildren();

        flipbookLoading.hidden = true;
        flipbookStage.hidden = true;
        flipbookControls.hidden = true;
        flipbookError.hidden = false;
        flipbookViewer.hidden = false;

        /*
         * Keep the original document link unavailable.
         */

        flipbookOpenOriginal.removeAttribute("href");
    }
}

/* =========================================================
   TRACK CURRENT PDF PAGE WHILE SCROLLING
   ========================================================= */

function updatePdfPageCounter() {

    if (!pdfPageRenderData.length) {
        return;
    }

    const readerRect =
        flipbookStage.getBoundingClientRect();

    const readerMiddle =
        readerRect.top + readerRect.height / 2;

    let closestPage = pdfPageRenderData[0];
    let smallestDistance = Infinity;

    pdfPageRenderData.forEach(pageData => {

        const pageRect =
            pageData.container.getBoundingClientRect();

        const pageMiddle =
            pageRect.top + pageRect.height / 2;

        const distance =
            Math.abs(readerMiddle - pageMiddle);

        if (distance < smallestDistance) {

            smallestDistance = distance;
            closestPage = pageData;

        }

    });

    pdfCurrentPage = closestPage.pageNumber;

    pdfPageCounter.textContent =
        `Page ${pdfCurrentPage} of ${pdfTotalPages}`;

}


/* Update the counter when the reader is scrolled. */

flipbookStage.addEventListener(
    "scroll",
    updatePdfPageCounter
);

/* =========================================================
   RESOURCE CARD CLICK
   ========================================================= */

resourceGrid.addEventListener(
    "click",
    (event) => {

        const button = event.target.closest(
            ".card-link"
        );

        if (!button) {
            return;
        }

        const resourceId =
            button.dataset.resourceId;

        openResource(resourceId);

    }
);


/* =========================================================
   FILTER BUTTONS
   ========================================================= */

filterButtons.forEach(
    button => {

        button.addEventListener(
            "click",
            () => {

                currentFilter =
                    button.dataset.filter;


                filterButtons.forEach(
                    item => {

                        const isActive =
                            item === button;


                        item.classList.toggle(
                            "active",
                            isActive
                        );


                        item.setAttribute(
                            "aria-selected",
                            isActive
                                ? "true"
                                : "false"
                        );

                    }
                );


                renderResources();

            }
        );

    }
);


/* =========================================================
   SEARCH
   ========================================================= */


resourceSearch.addEventListener(
    "input",
    event => {

        currentSearch =
            event.target.value;


        clearSearch.classList.toggle(
            "visible",
            currentSearch.length > 0
        );


        renderResources();

    }
);


/*
 * Author filter
 */

authorFilter.addEventListener(
    "change",
    event => {

        currentAuthor = event.target.value;

        renderResources();

    }
);


/*
 * From Date filter
 */

dateFromFilter.addEventListener(
    "change",
    event => {

        currentDateFrom = event.target.value;

        renderResources();

    }
);


/*
 * To Date filter
 */

dateToFilter.addEventListener(
    "change",
    event => {

        currentDateTo = event.target.value;

        renderResources();

    }
);


/* =========================================================
   CLEAR SEARCH
   ========================================================= */

clearSearch.addEventListener(
    "click",
    () => {

        resourceSearch.value =
            "";

        currentSearch =
            "";


        clearSearch.classList.remove(
            "visible"
        );


        resourceSearch.focus();


        renderResources();

    }
);


/* =========================================================
   RESET FILTERS
   ========================================================= */


resetFilters.addEventListener(
    "click",
    () => {

       currentAuthor = "";

currentDateFrom = "";

currentDateTo = "";


resourceSearch.value = "";

authorFilter.value = "";

dateFromFilter.value = "";

dateToFilter.value = "";

        clearSearch.classList.remove(
            "visible"
        );


        filterButtons.forEach(
            button => {

                const isActive =
                    button.dataset.filter ===
                    "all";


                button.classList.toggle(
                    "active",
                    isActive
                );


                button.setAttribute(
                    "aria-selected",
                    isActive
                        ? "true"
                        : "false"
                );

            }
        );


        renderResources();

    }
);


/* =========================================================
   OPEN RESOURCE
   ========================================================= */

function openResource(resourceId) {

    const resource =
        resources.find(
            item =>
                String(item.id) ===
                String(resourceId)
        );


    if (!resource) {

        return;

    }


    modalTitle.textContent =
        resource.title;


    modalCategory.textContent =
        resource.categoryLabel;


    modalDate.textContent =
        resource.date;


    modalAuthor.textContent =
        resource.author ||
        "OGL Research Team";


 modalDescription.textContent =
    resource.description ||
    "No description available.";

modalDescription.hidden = false;

resetFlipbookViewer();

modalContainer.classList.remove(
    "pdf-viewer-active"
);


    modalReadingTime.textContent =
        resource.readingTime;


    /*
     * Store resource ID
     */

    modalAction.dataset.resourceId =
        resource.id;


    /*
     * Store signed URL
     */

    modalAction.dataset.fileAccessUrl =
        resource.fileAccessUrl ||
        "";


    /*
     * Update action button
     */

    if (resource.fileAccessUrl) {

        modalAction.innerHTML =
            `
                Read full resource
                <span>→</span>
            `;


        modalAction.disabled =
            false;

    } else {

        modalAction.innerHTML =
            `
                Document unavailable
            `;


        modalAction.disabled =
            true;

    }


    /*
     * Open modal
     */

    resourceModal.classList.add(
        "active"
    );


    resourceModal.setAttribute(
        "aria-hidden",
        "false"
    );


    document.body.style.overflow =
        "hidden";


    modalClose.focus();

}



/* =========================================================
   RESOURCE CARD CLICK
   ========================================================= */

modalAction.addEventListener(
    "click",
    async () => {
        const resourceId =
            modalAction.dataset.resourceId;

        const resource =
            resources.find(
                item =>
                    String(item.id) ===
                    String(resourceId)
            );

        if (!resource) {
            return;
        }

        const fileAccessUrl =
            resource.fileAccessUrl;

        if (!fileAccessUrl) {
            alert(
                "The full resource document has not been uploaded yet."
            );
            return;
        }

        modalDescription.hidden = true;

        modalContainer.classList.add(
            "pdf-viewer-active"
        );

        modalAction.hidden = true;

        await loadFlipbook(fileAccessUrl);
    }
);


/* =========================================================
   FEATURED RESOURCE CLICK
   ========================================================= */

if (featuredButton) {

    featuredButton.addEventListener(
        "click",
        () => {

            if (
                featuredResourceData
            ) {

                openResource(
                    featuredResourceData.id
                );

            }

        }
    );

}


/* =========================================================
   MODAL CLOSE
   ========================================================= */

function closeResourceModal() {

    resourceModal.classList.remove(
        "active"
    );

    resourceModal.setAttribute(
        "aria-hidden",
        "true"
    );

    document.body.style.overflow = "";

    // Reset the flipbook and cancel pending rendering.
    resetFlipbookViewer();

    // Restore the resource description.
    modalDescription.hidden = false;

    // Restore the normal modal layout.
    modalContainer.classList.remove(
        "pdf-viewer-active"
    );

    // Show the action button again.
    modalAction.hidden = false;

}


/* =========================================================
   CLOSE BUTTON
   ========================================================= */

modalClose.addEventListener(
    "click",
    closeResourceModal
);


/* =========================================================
   OVERLAY CLOSE
   ========================================================= */

modalOverlay.addEventListener(
    "click",
    closeResourceModal
);


/* =========================================================
   ESCAPE KEY
   ========================================================= */

document.addEventListener(
    "keydown",
    event => {

        if (
            event.key === "Escape" &&
            resourceModal.classList.contains(
                "active"
            )
        ) {

            closeResourceModal();

        }

    }
);


/* =========================================================
   MOBILE MENU
   ========================================================= */

menuToggle.addEventListener(
    "click",
    () => {

        const isOpen =
            mobileNav.classList.toggle(
                "open"
            );


        menuToggle.setAttribute(
            "aria-expanded",
            isOpen
                ? "true"
                : "false"
        );

    }
);


/* =========================================================
   CLOSE MOBILE MENU WHEN NAVIGATING
   ========================================================= */

document.querySelectorAll(
    ".mobile-nav a"
).forEach(
    link => {

        link.addEventListener(
            "click",
            () => {

                mobileNav.classList.remove(
                    "open"
                );


                menuToggle.setAttribute(
                    "aria-expanded",
                    "false"
                );

            }
        );

    }
);


/* =========================================================
   SCROLL REVEAL
   ========================================================= */

let revealObserver;


function observeRevealElements() {

    const elements =
        document.querySelectorAll(
            ".reveal:not(.observed)"
        );


    if (!revealObserver) {

        revealObserver =
            new IntersectionObserver(
                entries => {

                    entries.forEach(
                        entry => {

                            if (
                                entry.isIntersecting
                            ) {

                                entry.target.classList.add(
                                    "visible"
                                );


                                entry.target.classList.add(
                                    "observed"
                                );


                                revealObserver.unobserve(
                                    entry.target
                                );

                            }

                        }
                    );

                },
                {
                    threshold: 0.12
                }
            );

    }


    elements.forEach(
        element => {

            element.classList.add(
                "observed"
            );


            revealObserver.observe(
                element
            );

        }
    );

}


/* =========================================================
   INITIALISE
   ========================================================= */

document.addEventListener(
    "DOMContentLoaded",
    () => {

        observeRevealElements();

        loadResources();

    }
);
