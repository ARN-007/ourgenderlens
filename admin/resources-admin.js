
/* =========================================================
   OGL CONTENT ADMIN
   Existing Resources API preserved.
   Other content types are UI-ready but not yet connected
   to their own backend endpoints.
   ========================================================= */

const API_BASE_URL =
    window.location.hostname === "127.0.0.1" || window.location.hostname === "localhost"
        ? "http://127.0.0.1:5000/api"
        : "https://ishhki-foundation-backend.onrender.com/api";
const RESOURCES_API = `${API_BASE_URL}/resources`;
const UPLOAD_API = `${RESOURCES_API}/upload`;

const ADMIN_LOGIN_API = `${API_BASE_URL}/admin/login`;
const ADMIN_SESSION_API = `${API_BASE_URL}/admin/session`;
const ADMIN_LOGOUT_API = `${API_BASE_URL}/admin/logout`;

let resources = [];
let editingResourceId = null;
let deletingResourceId = null;

/* =========================================================
   DOM ELEMENTS
   ========================================================= */

const $ = (id) => document.getElementById(id);

const resourceForm = $("resourceForm");
const resourceId = $("resourceId");
const resourceType = $("resourceType");
const resourceTitle = $("resourceTitle");
const resourceAuthor = $("resourceAuthor");
const resourceDate = $("resourceDate");
const resourceDescription = $("resourceDescription");
const resourceFile = $("resourceFile");
const resourceImageUrl = $("resourceImageUrl");
const resourceStatus = $("resourceStatus");
const resourceImages = $("resourceImages");

const currentFile = $("currentFile");
const formTitle = $("formTitle");
const saveButton = $("saveButton");
const cancelEdit = $("cancelEdit");
const refreshResources = $("refreshResources");
const loadingState = $("loadingState");
const adminResourceList = $("adminResourceList");
const adminEmpty = $("adminEmpty");
const statusMessage = $("statusMessage");

/* CONTENT LIBRARY FILTERS */

const contentSearch = $("contentSearch");
const contentTypeFilter = $("contentTypeFilter");
const contentStatusFilter = $("contentStatusFilter");
const clearContentFilters = $("clearContentFilters");

/* WEBSITE CONTENT STATE */

let editingContentType = null;
let deletingContentType = null;

const contentTypeBanner = $("contentTypeBanner");
const contentTypeIcon = $("contentTypeIcon");
const contentTypeHeading = $("contentTypeHeading");
const contentTypeDescription = $("contentTypeDescription");

const imageSelectionSummary = $("imageSelectionSummary");
const imagePreviewGrid = $("imagePreviewGrid");

const eventLocation = $("eventLocation");
const eventLink = $("eventLink");
const teamRole = $("teamRole");
const teamProfileLink = $("teamProfileLink");
const collaborationWebsite = $("collaborationWebsite");
const collaborationContact = $("collaborationContact");

const confirmModal = $("confirmModal");
const confirmOverlay = $("confirmOverlay");
const confirmTitle = $("confirmTitle");
const confirmText = $("confirmText");
const cancelDelete = $("cancelDelete");
const confirmDelete = $("confirmDelete");

/* =========================================================
   ADMIN AUTHENTICATION ELEMENTS
   ========================================================= */

const adminApp = $("adminApp");
const adminLoginScreen = $("adminLoginScreen");
const adminLoginForm = $("adminLoginForm");
const adminUsername = $("adminUsername");
const adminPassword = $("adminPassword");
const adminLoginButton = $("adminLoginButton");
const loginError = $("loginError");
const adminLogoutButton = $("adminLogoutButton");

/* =========================================================
   CONTENT TYPE CONFIGURATION
   ========================================================= */

const contentTypeInfo = {
    policy: {
        icon: "📄",
        heading: "Policy Brief",
        description: "Publish a policy brief in the Resources section.",
        button: "Save Resource"
    },
    explainer: {
        icon: "💡",
        heading: "Explainer",
        description: "Publish an explainer in the Resources section.",
        button: "Save Resource"
    },
    blog: {
        icon: "✍️",
        heading: "Blog",
        description: "Publish a blog in the Resources section.",
        button: "Save Resource"
    },
    event: {
        icon: "📅",
        heading: "Events",
        description: "Add event information and an event image.",
        button: "Prepare Event"
    },
    team: {
        icon: "👥",
        heading: "Our Team",
        description: "Add a team member's name, designation and profile picture.",
        button: "Prepare Team Profile"
    },
    collaboration: {
        icon: "🤝",
        heading: "Collaborations",
        description: "Add a partner organisation and its information.",
        button: "Prepare Collaboration"
    }
};

const RESOURCE_TYPES = ["policy", "explainer", "blog"];

const WEBSITE_TYPES = ["event", "team", "collaboration"];

/* =========================================================
   INITIALISE
   ========================================================= */

document.addEventListener("DOMContentLoaded", initialiseAdmin);

function initialiseAdmin() {
    if (adminLoginForm) {
        adminLoginForm.addEventListener("submit", handleAdminLogin);
    }

    if (adminLogoutButton) {
        adminLogoutButton.addEventListener("click", handleAdminLogout);
    }

    if (resourceForm) {
        resourceForm.addEventListener("submit", handleFormSubmit);
    }

    if (resourceType) {
        resourceType.addEventListener("change", () => {
            if (editingResourceId) {
                resetForm();
            }

            updateContentTypeForm();
        });
    }

    if (refreshResources) {
        refreshResources.addEventListener("click", loadResources);
    }

    /* CONTENT LIBRARY FILTER EVENTS */

if (contentSearch) {
    contentSearch.addEventListener("input", renderResources);
}

if (contentTypeFilter) {
    contentTypeFilter.addEventListener("change", renderResources);
}

if (contentStatusFilter) {
    contentStatusFilter.addEventListener("change", renderResources);
}

if (clearContentFilters) {
    clearContentFilters.addEventListener("click", () => {
        if (contentSearch) {
            contentSearch.value = "";
        }

        if (contentTypeFilter) {
            contentTypeFilter.value = "all";
        }

        if (contentStatusFilter) {
            contentStatusFilter.value = "all";
        }

        renderResources();
    });
}

    if (cancelEdit) {
        cancelEdit.addEventListener("click", resetForm);
    }

    if (cancelDelete) {
        cancelDelete.addEventListener("click", closeDeleteModal);
    }

    if (confirmOverlay) {
        confirmOverlay.addEventListener("click", closeDeleteModal);
    }

    if (confirmDelete) {
        confirmDelete.addEventListener("click", executeDelete);
    }

    if (resourceImages) {
        resourceImages.addEventListener("change", updateImagePreviews);
    }

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            closeDeleteModal();
        }
    });

    if (resourceStatus) {
        resourceStatus.value = "published";
    }

    updateContentTypeForm();

    /* Verify the admin session before showing the dashboard. */
    checkAdminSession();
}

/* =========================================================
   ADMIN AUTHENTICATION
   ========================================================= */

function showLogin(message = "") {
    if (adminApp) {
        adminApp.hidden = true;
    }

    if (adminLoginScreen) {
        adminLoginScreen.hidden = false;
    }

    if (loginError) {
        loginError.textContent = message;
        loginError.hidden = !message;
    }

    if (adminPassword) {
        adminPassword.value = "";
    }
}

function showAdmin() {
    if (adminLoginScreen) {
        adminLoginScreen.hidden = true;
    }

    if (adminApp) {
        adminApp.hidden = false;
    }

    if (loginError) {
        loginError.textContent = "";
        loginError.hidden = true;
    }

    loadResources();
}

async function checkAdminSession() {
    showLogin();

    try {
        const response = await fetch(ADMIN_SESSION_API, {
            method: "GET",
            credentials: "include",
            headers: {
                "Accept": "application/json"
            }
        });

        if (!response.ok) {
            showLogin(
                "Unable to verify your session. Please sign in again."
            );
            return;
        }

        const data = await response.json();

        if (data.authenticated === true) {
            showAdmin();
        } else {
            showLogin();
        }
    } catch (error) {
        console.error("SESSION CHECK ERROR:", error);

        showLogin(
            "Unable to connect to the server. Please try again."
        );
    }
}

async function handleAdminLogin(event) {
    event.preventDefault();

    if (!adminUsername || !adminPassword || !adminLoginButton) {
        return;
    }

    const username = adminUsername.value.trim();
    const password = adminPassword.value;

    if (!username || !password) {
        showLogin("Enter your username and password.");
        return;
    }

    adminLoginButton.disabled = true;
    adminLoginButton.textContent = "Signing in...";

    if (loginError) {
        loginError.hidden = true;
        loginError.textContent = "";
    }

    try {
        const response = await fetch(ADMIN_LOGIN_API, {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json"
            },
            body: JSON.stringify({
                username: username,
                password: password
            })
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok || data.success !== true) {
            showLogin(
                data.error || "Invalid username or password."
            );
            return;
        }

        if (adminLoginForm) {
            adminLoginForm.reset();
        }

        showAdmin();
    } catch (error) {
        console.error("ADMIN LOGIN ERROR:", error);

        showLogin(
            "Unable to connect to the server. Please try again."
        );
    } finally {
        adminLoginButton.disabled = false;
        adminLoginButton.innerHTML =
            'Sign In <span aria-hidden="true">→</span>';
    }
}

async function handleAdminLogout() {
    if (adminLogoutButton) {
        adminLogoutButton.disabled = true;
    }

    try {
        const response = await fetch(ADMIN_LOGOUT_API, {
            method: "POST",
            credentials: "include",
            headers: {
                "Accept": "application/json"
            }
        });

        if (!response.ok) {
            throw new Error("The server could not end the session.");
        }

        showLogin("You have been logged out.");
    } catch (error) {
        console.error("ADMIN LOGOUT ERROR:", error);

        showStatus(
            "Could not confirm logout with the server. Check your connection and try again.",
            "error"
        );
    } finally {
        if (adminLogoutButton) {
            adminLogoutButton.disabled = false;
        }
    }
}

function adminFetch(url, options = {}) {
    return fetch(url, {
        ...options,
        credentials: "include"
    }).then(response => {
        if (response.status === 401) {
            showLogin(
                "Your admin session has expired. Please sign in again."
            );

            throw new Error(
                "Your admin session has expired. Please sign in again."
            );
        }

        return response;
    });
}

/* =========================================================
   DYNAMIC FORM
   ========================================================= */

function setGroupVisible(field, visible) {
    if (!field) return;

    const group = field.closest(".form-group");

    if (group) {
        group.hidden = !visible;
    }
}

function setFieldRequired(field, required) {
    if (field) {
        field.required = required;
    }
}

function setFieldLabel(fieldId, text) {
    const label = document.querySelector(`label[for="${fieldId}"]`);

    if (label) {
        label.textContent = text;
    }
}

function setFieldPlaceholder(field, text) {
    if (field) {
        field.placeholder = text;
    }
}

function updateContentTypeForm() {
    if (!resourceType) return;

    const type = resourceType.value;
    const info = contentTypeInfo[type];

    if (contentTypeBanner) {
        contentTypeBanner.hidden = !info;
    }

    if (info) {
        if (contentTypeIcon) {
            contentTypeIcon.textContent = info.icon;
        }

        if (contentTypeHeading) {
            contentTypeHeading.textContent = info.heading;
        }

        if (contentTypeDescription) {
            contentTypeDescription.textContent = info.description;
        }
    }

    const isResource = RESOURCE_TYPES.includes(type);
    const isTeam = type === "team";
    const isEvent = type === "event";
    const isCollaboration = type === "collaboration";
    const isWebsiteContent = WEBSITE_TYPES.includes(type);

    /* Shared field visibility */

   setGroupVisible(resourceAuthor, isResource || isTeam);
setGroupVisible(resourceDate, isResource || isEvent);

setGroupVisible(
    resourceDescription,
    isResource || isTeam || isEvent || isCollaboration
);

setGroupVisible(resourceFile, isResource);
setGroupVisible(resourceImageUrl, isResource);
setGroupVisible(resourceStatus, isResource || isEvent || isCollaboration);
    /* Event-only fields */

    setGroupVisible(eventLocation, isEvent);
    setGroupVisible(eventLink, isEvent);

 /* Team-specific fields */

setGroupVisible(teamRole, false);
setGroupVisible(teamProfileLink, isTeam);

    /* Collaboration-only fields */

    setGroupVisible(collaborationWebsite, isCollaboration);
    setGroupVisible(collaborationContact, isCollaboration);

    /* Image picker: one image for website profiles,
       multiple images for the resource gallery. */

    const imageGroup = resourceImages
        ? resourceImages.closest(".form-group")
        : null;

    if (imageGroup) {
        imageGroup.hidden = !isWebsiteContent;
    }

    if (resourceImages) {
        resourceImages.multiple = false;

      resourceImages.accept =
    "image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif";
    
        const imagesLabel = $("imagesLabel");

        if (imagesLabel) {
            imagesLabel.textContent = isTeam
                ? "Profile Picture"
                : isEvent
                    ? "Event Image"
                    : isCollaboration
                        ? "Partner Logo / Image"
                        : "Images / Gallery";
        }

        const filePrompt = $("imagesHelp");

        if (filePrompt) {
            filePrompt.textContent = isTeam
                ? "Choose one JPG, PNG or WebP profile picture."
                : isEvent
                    ? "Choose event images in JPG, PNG or WebP format."
                    : "Choose partner logos or images in JPG, PNG or WebP format.";
        }
    }

    /* Adjust field labels and placeholders */

    setFieldLabel(
        "resourceTitle",
        isTeam ? "Name" :
        isCollaboration ? "Organisation Name" :
        isEvent ? "Event Title" : "Title"
    );

    setFieldPlaceholder(
        resourceTitle,
        isTeam ? "Enter team member's name" :
        isCollaboration ? "Enter organisation name" :
        isEvent ? "Enter event title" : "Enter a title"
    );

    setFieldLabel(
        "resourceAuthor",
        isTeam ? "Designation" : "Author"
    );

    setFieldPlaceholder(
        resourceAuthor,
        isTeam ? "e.g. Research Lead" : "OGL Research Team"
    );

    setFieldLabel(
        "resourceDate",
        isEvent ? "Event Date" : "Publication Date"
    );

    setFieldLabel(
        "resourceDescription",
        isEvent ? "Event Description" :
        isCollaboration ? "Partnership Description" :
        "Description"
    );

    /* Required fields depend on the selected content type */

    setFieldRequired(resourceType, true);

    setFieldRequired(
        resourceTitle,
        isResource || isTeam || isEvent || isCollaboration
    );

    setFieldRequired(
        resourceAuthor,
        isResource || isTeam
    );

    setFieldRequired(
        resourceDate,
        isResource || isEvent
    );

    setFieldRequired(
        resourceDescription,
        isResource || isEvent || isCollaboration
    );

    setFieldRequired(resourceFile, false);
    setFieldRequired(resourceImageUrl, false);
    setFieldRequired(resourceStatus, false);

    setFieldRequired(eventLocation, false);
    setFieldRequired(eventLink, false);
    setFieldRequired(collaborationWebsite, false);
    setFieldRequired(collaborationContact, false);

    /* Team profile picture is required for a new team profile.
       During editing, a new image is optional until the backend
       supports profile image updates. */

    if (resourceImages) {
        resourceImages.required = isTeam && !editingResourceId;
    }

    /* Update action text */

    if (saveButton && !editingResourceId) {
        saveButton.innerHTML =
            `${info ? info.button : "Save Content"} <span aria-hidden="true">→</span>`;
    }

    /* Don't leave old image selections attached to a new type */

    if (resourceImages && !isResource) {
        updateImagePreviews();
    }
}

/* =========================================================
   IMAGE PREVIEWS
   ========================================================= */

function updateImagePreviews() {
    if (!resourceImages) return;

    const files = Array.from(resourceImages.files || []);
    const maxImageSize = 10 * 1024 * 1024;

    if (imagePreviewGrid) {
        imagePreviewGrid.replaceChildren();
    }

    const invalidFile = files.find(file => {
              const validType = [
            "image/jpeg",
            "image/png",
            "image/webp",
            "image/gif"
        ].includes(file.type);
        return !validType || file.size > maxImageSize;
    });

    if (invalidFile) {
        showStatus(
            `"${invalidFile.name}" is invalid. Use JPG, PNG or WebP images up to 10 MB each.`,
            "error"
        );

        resourceImages.value = "";

        if (imageSelectionSummary) {
            imageSelectionSummary.textContent = "No images selected.";
        }

        return;
    }

       if (imageSelectionSummary) {
        imageSelectionSummary.textContent = files.length
            ? `${files.length} image${files.length === 1 ? "" : "s"} selected and ready to upload.`
            : "No new images selected.";
    }

    if (!imagePreviewGrid) return;

    files.forEach(file => {
        const item = document.createElement("div");
        item.className = "image-preview-item";

        const image = document.createElement("img");
        image.alt = file.name;
        image.loading = "lazy";

        const reader = new FileReader();

        reader.onload = () => {
            image.src = reader.result;
        };

        reader.readAsDataURL(file);

        item.appendChild(image);
        imagePreviewGrid.appendChild(item);
    });
}

/* =========================================================
   LOAD EXISTING RESOURCES
   ========================================================= */

async function loadResources() {
    showLoading();
    hideStatus();

    try {
        /*
         * Load the existing Resources first.
         * Do not change the working Resources API.
         */

        const response = await adminFetch(RESOURCES_API, {
            method: "GET",
            headers: {
                Accept: "application/json"
            }
        });

        const data = await readJsonResponse(response);

        if (!response.ok) {
            throw new Error(
                data.error ||
                data.details ||
                `Unable to load resources (${response.status}).`
            );
        }

        const resourceRecords = Array.isArray(data)
            ? data
            : Array.isArray(data.resources)
                ? data.resources
                : [];

        resources = resourceRecords.map(item => ({
            ...item,
            type: item.type || "policy",
            _contentKind: "resource"
        }));

        /*
         * Load website content separately.
         * A failed website-content request must not
         * remove the existing Resources list.
         */

        const websiteTypes = [
            {
                type: "team",
                endpoint: `${API_BASE_URL}/team`,
                titleField: "name",
                kind: "team"
            },
            {
                type: "event",
                endpoint: `${API_BASE_URL}/events`,
                titleField: "title",
                kind: "event"
            },
            {
                type: "collaboration",
                endpoint: `${API_BASE_URL}/collaborations`,
                titleField: "organisation_name",
                kind: "collaboration"
            }
        ];

        for (const config of websiteTypes) {
            try {
                const websiteResponse = await adminFetch(
                    config.endpoint,
                    {
                        method: "GET",
                        headers: {
                            Accept: "application/json"
                        }
                    }
                );

                const websiteData = await readJsonResponse(
                    websiteResponse
                );

                if (!websiteResponse.ok) {
                    throw new Error(
                        websiteData.error ||
                        `Unable to load ${config.type}.`
                    );
                }

                const records = Array.isArray(websiteData)
                    ? websiteData
                    : Array.isArray(websiteData.data)
                        ? websiteData.data
                        : [];

                records.forEach(record => {
                    resources.push({
                        ...record,
                        type: config.type,
                        title: record[config.titleField] || "",
                        _contentKind: config.kind
                    });
                });

            } catch (error) {
                if (
                    error.message &&
                    error.message.includes("session has expired")
                ) {
                    throw error;
                }

                console.error(
                    `Unable to load ${config.type}:`,
                    error
                );
            }
        }

        renderResources();

    } catch (error) {
        console.error("LOAD CONTENT ERROR:", error);

        if (
            error.message &&
            error.message.includes("session has expired")
        ) {
            return;
        }

        hideLoading();

        if (adminResourceList) {
            adminResourceList.replaceChildren();
        }

        showStatus(
            `${error.message} Check the backend connection and try Refresh.`,
            "error"
        );
    }
}

/* =========================================================
   RENDER EXISTING RESOURCES
   ========================================================= */

function renderResources() {
    hideLoading();

    if (!adminResourceList) {
        return;
    }

    adminResourceList.replaceChildren();

    const searchTerm = contentSearch
        ? contentSearch.value.trim().toLowerCase()
        : "";

    const selectedType = contentTypeFilter
        ? contentTypeFilter.value
        : "all";

    const selectedStatus = contentStatusFilter
        ? contentStatusFilter.value
        : "all";

    const filteredResources = resources.filter(item => {
        const title = item.title || "";
        const description = item.description || "";
        const author = item.author || item.designation || "";
        const organisation = item.organisation_name || "";
        const status = (item.status || "published").toLowerCase();

        const searchableText = [
            title,
            description,
            author,
            organisation,
            item.location || "",
            item.event_date || "",
            item.website_url || ""
        ].join(" ").toLowerCase();

        const matchesSearch =
            !searchTerm || searchableText.includes(searchTerm);

        const matchesType =
            selectedType === "all" || item.type === selectedType;

        const matchesStatus =
            selectedStatus === "all" || status === selectedStatus;

        return matchesSearch && matchesType && matchesStatus;
    });

    if (filteredResources.length === 0) {
        if (adminEmpty) {
            adminEmpty.hidden = false;

            const emptyTitle = $("adminEmptyTitle");
            const emptyMessage = $("adminEmptyMessage");

            if (emptyTitle) {
                emptyTitle.textContent = "No matching content";
            }

            if (emptyMessage) {
                emptyMessage.textContent =
                    "Try changing your search or filters.";
            }
        }

        return;
    }

    if (adminEmpty) {
        adminEmpty.hidden = true;
    }

    filteredResources.forEach(item => {
        adminResourceList.appendChild(createResourceCard(item));
    });
}

function createResourceCard(resource) {
    const item = document.createElement("article");

    item.className = "admin-resource-item";
    item.dataset.id = resource.id || "";
    item.dataset.type = resource.type || "";

    const info = document.createElement("div");
    info.className = "admin-resource-info";

    const type = document.createElement("span");
    type.className = "admin-resource-type";
    type.textContent = formatResourceType(resource.type);

    const title = document.createElement("h3");
    title.className = "admin-resource-title";
    title.textContent = resource.title || "Untitled Content";

    const meta = document.createElement("div");
    meta.className = "admin-resource-meta";

    const author =
        resource.author ||
        resource.designation ||
        resource.organisation_name ||
        resource.location ||
        "";

    const date =
        resource.publication_date ||
        resource.event_date ||
        "";

    meta.textContent = [
        author,
        date ? formatDate(date) : "",
        formatStatus(resource.status || "published")
    ].filter(Boolean).join(" · ");

    info.append(type, title, meta);

    const actions = document.createElement("div");
    actions.className = "admin-resource-actions";

    const viewUrl =
        resource.file_access_url ||
        resource.image_access_url ||
        "";

    if (viewUrl) {
        const viewButton = document.createElement("a");

        viewButton.href = viewUrl;
        viewButton.target = "_blank";
        viewButton.rel = "noopener noreferrer";
        viewButton.textContent = "View";

        actions.appendChild(viewButton);
    }

    const editButton = document.createElement("button");

    editButton.type = "button";
    editButton.textContent = "Edit";

    editButton.addEventListener("click", () => {
        editResource(resource.id, resource.type);
    });

    const deleteButton = document.createElement("button");

    deleteButton.type = "button";
    deleteButton.className = "delete-resource";
    deleteButton.textContent = "Delete";

    deleteButton.addEventListener("click", () => {
        openDeleteModal(resource.id, resource.type);
    });

    actions.append(editButton, deleteButton);
    item.append(info, actions);

    return item;
}

function createResourceCard(resource) {
    const item = document.createElement("article");
    item.className = "admin-resource-item";
    item.dataset.id = resource.id || "";

    const info = document.createElement("div");
    info.className = "admin-resource-info";

    const type = document.createElement("span");
    type.className = "admin-resource-type";
    type.textContent = formatResourceType(resource.type);

    const title = document.createElement("h3");
    title.className = "admin-resource-title";
    title.textContent = resource.title || "Untitled Resource";

    const meta = document.createElement("div");
    meta.className = "admin-resource-meta";

    const author = resource.author || "No author";
    const date = resource.publication_date
        ? formatDate(resource.publication_date)
        : "";

    meta.textContent =
        `${author}${date ? " · " + date : ""} · ${formatStatus(resource.status)}`;

    info.append(type, title, meta);

    const actions = document.createElement("div");
    actions.className = "admin-resource-actions";

    if (resource.file_access_url) {
        const viewButton = document.createElement("a");
        viewButton.href = resource.file_access_url;
        viewButton.target = "_blank";
        viewButton.rel = "noopener noreferrer";
        viewButton.textContent = "View";
        actions.appendChild(viewButton);
    }

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.textContent = "Edit";
    editButton.addEventListener("click", () => editResource(resource.id, resource.type));

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-resource";
    deleteButton.textContent = "Delete";
    deleteButton.addEventListener("click", () => openDeleteModal(resource.id, resource.type));

    actions.append(editButton, deleteButton);
    item.append(info, actions);

    return item;
}

/* =========================================================
   FORM SUBMISSION
   ========================================================= */

/* =========================================================
   FORM SUBMISSION
   Resources + Team + Events + Collaborations
   ========================================================= */

async function handleFormSubmit(event) {
    event.preventDefault();

    hideStatus();

    const type = resourceType ? resourceType.value : "";

    if (!type || !contentTypeInfo[type]) {
        showStatus("Please select a content type.", "error");
        return;
    }

    if (!RESOURCE_TYPES.includes(type) && !WEBSITE_TYPES.includes(type)) {
        showStatus("Please select a supported content type.", "error");
        return;
    }

    if (!validateCurrentType(type)) {
        return;
    }

    setFormLoading(true);

    try {
        /*
         * WEBSITE CONTENT
         * Team, Events and Collaborations
         */

       if (WEBSITE_TYPES.includes(type)) {
    await saveWebsiteContent(type);

    showStatus(
        `${contentTypeInfo[type].heading} ${
            editingContentType === type ? "updated" : "saved"
        } successfully.`,
        "success"
    );

    resetForm();
    await loadResources();

    return;
}

        /*
         * EXISTING RESOURCES FUNCTIONALITY
         * Keep the current Resources API unchanged.
         */

        let fileUrl = getExistingFileUrl();

        if (resourceFile && resourceFile.files.length) {
            const file = resourceFile.files[0];

            validateDocument(file);
            fileUrl = await uploadFile(file);
        }

        const payload = {
            title: resourceTitle.value.trim(),
            type,
            description: resourceDescription.value.trim(),
            author: resourceAuthor.value.trim(),
            publication_date: resourceDate.value,
            file_url: fileUrl,
            image_url: resourceImageUrl.value.trim(),
            status: resourceStatus.value || "published"
        };

        if (editingResourceId) {
            await updateResource(editingResourceId, payload);

            showStatus(
                "Resource updated successfully.",
                "success"
            );
        } else {
            await createResource(payload);

            showStatus(
                "Resource added successfully.",
                "success"
            );
        }

        resetForm();
        await loadResources();

    } catch (error) {
        console.error("SAVE CONTENT ERROR:", error);

        showStatus(
            error.message || "Failed to save content.",
            "error"
        );

    } finally {
        setFormLoading(false);
    }
}


/* =========================================================
   SAVE TEAM / EVENT / COLLABORATION
   ========================================================= */

async function saveWebsiteContent(type) {
    const configurations = {
        team: {
            endpoint: `${API_BASE_URL}/team`,
            uploadType: "team_members"
        },

        event: {
            endpoint: `${API_BASE_URL}/events`,
            uploadType: "events"
        },

        collaboration: {
            endpoint: `${API_BASE_URL}/collaborations`,
            uploadType: "collaborations"
        }
    };

    const config = configurations[type];

    if (!config) {
        throw new Error("Unsupported website content type.");
    }

    /*
     * The current database schema has one image_url field
     * per record, so upload at most one image.
     */

    const selectedImages = resourceImages
        ? Array.from(resourceImages.files)
        : [];

    if (selectedImages.length > 1) {
        throw new Error(
            "Please select only one image. The current backend supports one image per record."
        );
    }

    let imageUrl = resourceImageUrl
        ? resourceImageUrl.value.trim()
        : "";

    if (selectedImages.length === 1) {
        imageUrl = await uploadWebsiteImage(
            selectedImages[0],
            config.uploadType
        );
    }

    let payload;

    if (type === "team") {
        payload = {
            name: resourceTitle.value.trim(),
            designation: resourceAuthor.value.trim(),
            bio: resourceDescription
                ? resourceDescription.value.trim()
                : "",
            profile_link: teamProfileLink
                ? teamProfileLink.value.trim()
                : "",
            image_url: imageUrl
        };

    } else if (type === "event") {
        payload = {
            title: resourceTitle.value.trim(),
            description: resourceDescription.value.trim(),
            event_date: resourceDate.value,
            location: eventLocation
                ? eventLocation.value.trim()
                : "",
            event_link: eventLink
                ? eventLink.value.trim()
                : "",
            image_url: imageUrl,
            status: resourceStatus.value || "published"
        };

    } else {
        payload = {
            organisation_name: resourceTitle.value.trim(),
            description: resourceDescription.value.trim(),
            website_url: collaborationWebsite
                ? collaborationWebsite.value.trim()
                : "",
            contact_email: collaborationContact
                ? collaborationContact.value.trim()
                : "",
            image_url: imageUrl,
            status: resourceStatus.value || "published"
        };
    }

   const isEditingWebsiteContent =
    Boolean(editingResourceId) &&
    editingContentType === type;

const endpoint = isEditingWebsiteContent
    ? `${config.endpoint}/${encodeURIComponent(editingResourceId)}`
    : config.endpoint;

const response = await adminFetch(endpoint, {
    method: isEditingWebsiteContent ? "PUT" : "POST",

    headers: {
        "Content-Type": "application/json",
        Accept: "application/json"
    },

    body: JSON.stringify(payload)
});

    const data = await readJsonResponse(response);

    if (!response.ok) {
        throw new Error(
            data.error ||
            data.details ||
            `Failed to save ${type} (${response.status}).`
        );
    }

    return data;
}


/* =========================================================
   UPLOAD WEBSITE CONTENT IMAGE
   ========================================================= */

async function uploadWebsiteImage(file, contentType) {
    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/gif"
    ];

    if (!allowedTypes.includes(file.type)) {
        throw new Error(
            "Please select a JPG, PNG, WebP or GIF image."
        );
    }

    const maxImageSize = 10 * 1024 * 1024;

    if (file.size > maxImageSize) {
        throw new Error(
            "The image is too large. Maximum allowed size is 10 MB."
        );
    }

    const formData = new FormData();

    formData.append("file", file);
    formData.append("content_type", contentType);

    const response = await adminFetch(
        `${API_BASE_URL}/content/upload`,
        {
            method: "POST",
            body: formData
        }
    );

    const data = await readJsonResponse(response);

    if (!response.ok) {
        throw new Error(
            data.error ||
            data.details ||
            `Image upload failed (${response.status}).`
        );
    }

    if (!data.image_url) {
        throw new Error(
            "Image upload did not return an image storage path."
        );
    }

    return data.image_url;
}


/* =========================================================
   CREATE RESOURCE
   ========================================================= */

async function createResource(payload) {
    const response = await adminFetch(RESOURCES_API, {
        method: "POST",

        headers: {
            "Content-Type": "application/json",
            Accept: "application/json"
        },

        body: JSON.stringify(payload)
    });

    const data = await readJsonResponse(response);

    if (!response.ok) {
        throw new Error(
            data.error ||
            data.details ||
            `Failed to create resource (${response.status}).`
        );
    }

    return data;
}


/* =========================================================
   UPLOAD RESOURCE DOCUMENT
   ========================================================= */

async function uploadFile(file) {
    const formData = new FormData();

    formData.append("file", file);

    const response = await adminFetch(UPLOAD_API, {
        method: "POST",
        body: formData
    });

    const data = await readJsonResponse(response);

    if (!response.ok) {
        throw new Error(
            data.error ||
            data.details ||
            `File upload failed (${response.status}).`
        );
    }

    if (!data.file_url) {
        throw new Error(
            "Upload succeeded without returning a storage path."
        );
    }

    return data.file_url;
}

function validateCurrentType(type) {
    const requiredFields = [];

    if (type === "team") {
        requiredFields.push(
            [resourceTitle, "Please enter the team member's name."],
            [resourceAuthor, "Please enter the designation."]
        );

        if (!editingResourceId && (!resourceImages || !resourceImages.files.length)) {
            showStatus("Please select a profile picture.", "error");
            return false;
        }

    } else if (type === "event") {
        requiredFields.push(
            [resourceTitle, "Please enter the event title."],
            [resourceDate, "Please select the event date."],
            [resourceDescription, "Please enter the event description."]
        );

    } else if (type === "collaboration") {
        requiredFields.push(
            [resourceTitle, "Please enter the organisation name."],
            [resourceDescription, "Please enter the partnership description."]
        );

    } else {
        requiredFields.push(
            [resourceTitle, "Please enter a title."],
            [resourceAuthor, "Please enter the author."],
            [resourceDate, "Please select a publication date."],
            [resourceDescription, "Please enter a description."]
        );
    }

    for (const [field, message] of requiredFields) {
        if (!field || !field.value.trim()) {
            showStatus(message, "error");

            if (field) {
                field.focus();
            }

            return false;
        }
    }

    return true;
}

/* =========================================================
   CREATE RESOURCE
   ========================================================= */

async function createResource(payload) {
    const response = await adminFetch(RESOURCES_API, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Accept: "application/json"
        },
        body: JSON.stringify(payload)
    });

    const data = await readJsonResponse(response);

    if (!response.ok) {
        throw new Error(
            data.error || data.details ||
            `Failed to create resource (${response.status}).`
        );
    }

    return data;
}

/* =========================================================
   UPLOAD RESOURCE DOCUMENT
   ========================================================= */

async function uploadFile(file) {
    const formData = new FormData();
    formData.append("file", file);

    const response = await adminFetch(UPLOAD_API, {
        method: "POST",
        body: formData
    });

    const data = await readJsonResponse(response);

    if (!response.ok) {
        throw new Error(
            data.error || data.details ||
            `File upload failed (${response.status}).`
        );
    }

    if (!data.file_url) {
        throw new Error("Upload succeeded without returning a storage path.");
    }

    return data.file_url;
}

/* =========================================================
   UPDATE RESOURCE
   ========================================================= */

async function updateResource(id, payload) {
    const response = await adminFetch(
        `${RESOURCES_API}/${encodeURIComponent(id)}`,
        {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                Accept: "application/json"
            },
            body: JSON.stringify(payload)
        }
    );

    const data = await readJsonResponse(response);

    if (!response.ok) {
        throw new Error(
            data.error || data.details ||
            `Failed to update resource (${response.status}).`
        );
    }

    return data;
}

/* =========================================================
   EDIT RESOURCE
   ========================================================= */

function editResource(id, type) {
    const resource = resources.find(item =>
        String(item.id) === String(id) &&
        item.type === type
    );

    if (!resource) {
        showStatus("Content could not be found.", "error");
        return;
    }

    editingResourceId = resource.id;
    editingContentType = type;

    if (resourceId) {
        resourceId.value = resource.id;
    }

    if (resourceType) {
        resourceType.value = type;
    }

    updateContentTypeForm();

    if (resourceTitle) {
        resourceTitle.value =
            resource.title ||
            resource.name ||
            resource.organisation_name ||
            "";
    }

    if (resourceAuthor) {
        resourceAuthor.value =
            resource.author ||
            resource.designation ||
            "";
    }

    if (resourceDate) {
        resourceDate.value = normaliseDateForInput(
            resource.publication_date ||
            resource.event_date ||
            ""
        );
    }

    if (resourceDescription) {
        resourceDescription.value = resource.description || "";
    }

    if (resourceImageUrl) {
        resourceImageUrl.value = resource.image_url || "";
    }

    if (resourceStatus) {
        resourceStatus.value = resource.status || "published";
    }

    if (eventLocation) {
        eventLocation.value = resource.location || "";
    }

    if (eventLink) {
        eventLink.value = resource.event_link || "";
    }

    if (teamProfileLink) {
        teamProfileLink.value = resource.profile_link || "";
    }

    if (collaborationWebsite) {
        collaborationWebsite.value = resource.website_url || "";
    }

    if (collaborationContact) {
        collaborationContact.value = resource.contact_email || "";
    }

    if (resourceFile) {
        resourceFile.value = "";
    }

    if (resourceImages) {
        resourceImages.value = "";
    }

    updateImagePreviews();

    if (currentFile) {
        currentFile.textContent = resource.file_url
            ? "Existing document attached. Choose a new file to replace it."
            : "No document attached. PDF, DOC or DOCX.";
    }

    if (formTitle) {
        formTitle.textContent = `Edit ${contentTypeInfo[type]?.heading || "Content"}`;
    }

    if (saveButton) {
        saveButton.innerHTML =
            `Update ${contentTypeInfo[type]?.heading || "Content"} <span aria-hidden="true">→</span>`;
    }

    if (cancelEdit) {
        cancelEdit.hidden = false;
    }

    if (resourceForm) {
        resourceForm.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }
}
function getExistingFileUrl() {
    if (!editingResourceId) return null;

    const resource = resources.find(
        item => String(item.id) === String(editingResourceId)
    );

    return resource ? resource.file_url || null : null;
}

/* =========================================================
   RESET FORM
   ========================================================= */

function resetForm() {
    editingResourceId = null;
    editingContentType = null;

    if (resourceForm) resourceForm.reset();

    if (resourceId) resourceId.value = "";
    if (resourceStatus) resourceStatus.value = "published";

    if (resourceImages) resourceImages.value = "";
    if (resourceFile) resourceFile.value = "";

    if (formTitle) formTitle.textContent = "Add New Content";

    if (cancelEdit) cancelEdit.hidden = true;

    if (currentFile) {
        currentFile.textContent =
            "Leave empty when editing to keep the existing document.";
    }

    if (imageSelectionSummary) {
        imageSelectionSummary.textContent = "No new images selected.";
    }

    if (imagePreviewGrid) {
        imagePreviewGrid.replaceChildren();
    }

    updateContentTypeForm();
}

/* =========================================================
   DELETE RESOURCE
   ========================================================= */

function openDeleteModal(id, type) {
    const resource = resources.find(item =>
        String(item.id) === String(id) &&
        item.type === type
    );

    if (!resource) {
        showStatus("Content could not be found.", "error");
        return;
    }

    deletingResourceId = resource.id;
    deletingContentType = type;

    if (confirmTitle) {
        confirmTitle.textContent = "Delete content?";
    }

    if (confirmText) {
        confirmText.textContent =
            `Are you sure you want to delete "${resource.title || resource.name || resource.organisation_name || "this item"}"? This action cannot be undone.`;
    }

    if (confirmModal) {
        confirmModal.setAttribute("aria-hidden", "false");
        confirmModal.classList.add("is-open");
    }
}

function closeDeleteModal() {
    deletingResourceId = null;
    deletingContentType = null;

    if (confirmModal) {
        confirmModal.setAttribute("aria-hidden", "true");
        confirmModal.classList.remove("is-open");
    }
}

async function executeDelete() {
    if (
        deletingResourceId === null ||
        deletingResourceId === undefined
    ) {
        return;
    }

    const id = deletingResourceId;
    const type = deletingContentType;

    const endpoints = {
        policy: RESOURCES_API,
        explainer: RESOURCES_API,
        blog: RESOURCES_API,
        team: `${API_BASE_URL}/team`,
        event: `${API_BASE_URL}/events`,
        collaboration: `${API_BASE_URL}/collaborations`
    };

    const baseEndpoint = endpoints[type];

    if (!baseEndpoint) {
        showStatus("Unsupported content type for deletion.", "error");
        closeDeleteModal();
        return;
    }

    try {
        if (confirmDelete) {
            confirmDelete.disabled = true;
            confirmDelete.textContent = "Deleting...";
        }

        const response = await adminFetch(
            `${baseEndpoint}/${encodeURIComponent(id)}`,
            {
                method: "DELETE",
                headers: {
                    Accept: "application/json"
                }
            }
        );

        const data = await readJsonResponse(response);

        if (!response.ok) {
            throw new Error(
                data.error ||
                data.details ||
                `Failed to delete content (${response.status}).`
            );
        }

        closeDeleteModal();

        showStatus("Content deleted successfully.", "success");

        await loadResources();

    } catch (error) {
        console.error("DELETE CONTENT ERROR:", error);

        if (
            !error.message ||
            !error.message.includes("session has expired")
        ) {
            closeDeleteModal();

            showStatus(
                error.message || "Failed to delete content.",
                "error"
            );
        }
    } finally {
        if (confirmDelete) {
            confirmDelete.disabled = false;
            confirmDelete.textContent = "Delete";
        }
    }
}

/* =========================================================
   DOCUMENT VALIDATION
   ========================================================= */

function validateDocument(file) {
    const maxSize = 50 * 1024 * 1024;
    const allowedExtensions = ["pdf", "doc", "docx"];

    if (file.size > maxSize) {
        throw new Error("File is too large. Maximum file size is 50 MB.");
    }

    const extension = file.name.includes(".")
        ? file.name.toLowerCase().split(".").pop()
        : "";

    if (!allowedExtensions.includes(extension)) {
        throw new Error("Only PDF, DOC and DOCX files are allowed.");
    }
}

/* =========================================================
   LOADING AND STATUS
   ========================================================= */

function setFormLoading(loading) {
    if (!saveButton) return;

    saveButton.disabled = loading;

    if (loading) {
        saveButton.textContent = "Saving...";
        return;
    }

    if (editingResourceId) {
        saveButton.innerHTML = 'Update Resource <span aria-hidden="true">→</span>';
    } else {
        const info = contentTypeInfo[resourceType.value];

        saveButton.innerHTML =
            `${info ? info.button : "Save Content"} <span aria-hidden="true">→</span>`;
    }
}

function showLoading() {
    if (loadingState) loadingState.hidden = false;
    if (adminResourceList) adminResourceList.replaceChildren();
    if (adminEmpty) adminEmpty.hidden = true;
}

function hideLoading() {
    if (loadingState) loadingState.hidden = true;
}

function showStatus(message, type = "error") {
    if (!statusMessage) return;

    statusMessage.textContent = message;
    statusMessage.hidden = false;
    statusMessage.className = `status-message ${type}`;

    if (type === "success") {
        setTimeout(hideStatus, 4000);
    }
}

function hideStatus() {
    if (!statusMessage) return;

    statusMessage.hidden = true;
    statusMessage.textContent = "";
}

/* =========================================================
   RESPONSE HANDLING
   ========================================================= */

async function readJsonResponse(response) {
    const text = await response.text();

    if (!text) return {};

    try {
        return JSON.parse(text);
    } catch {
        return {
            error: "The server returned an invalid response."
        };
    }
}

/* =========================================================
   FORMATTING HELPERS
   ========================================================= */

function formatResourceType(type) {
    const labels = {
        policy: "Policy Brief",
        explainer: "Explainer",
        blog: "Blog",
        event: "Event",
        team: "Our Team",
        collaboration: "Collaboration"
    };

    return labels[type] || type || "Resource";
}

function formatStatus(status) {
    if (!status) return "Published";

    return status.charAt(0).toUpperCase() + status.slice(1);
}

function formatDate(value) {
    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

function normaliseDateForInput(value) {
    if (!value) return "";

    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return value;
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "";

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}
