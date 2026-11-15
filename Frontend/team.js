/* =========================================================
   OUR GENDER LENS
   OUR TEAM PAGE
   Backend-connected JavaScript
========================================================= */

"use strict";

document.addEventListener("DOMContentLoaded", () => {

    /* =====================================================
       ELEMENTS
    ===================================================== */

    const pageLoader = document.getElementById("pageLoader");
    const siteHeader = document.getElementById("siteHeader");
    const menuToggle = document.getElementById("menuToggle");
    const mobileNavigation = document.getElementById("mobileNavigation");
    const revealElements = document.querySelectorAll(".reveal");

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;


    /* =====================================================
       PAGE LOADER
    ===================================================== */

    const hidePageLoader = () => {
        if (!pageLoader) return;

        pageLoader.classList.add("hidden");
    };

    window.addEventListener("load", () => {
        window.setTimeout(hidePageLoader, 350);
    });

    if (document.readyState === "complete") {
        window.setTimeout(hidePageLoader, 350);
    }


    /* =====================================================
       HEADER SCROLL EFFECT
    ===================================================== */

    let lastHeaderScrollState = null;

    const handleHeaderScroll = () => {
        if (!siteHeader) return;

        const isScrolled = window.scrollY > 30;

        if (isScrolled === lastHeaderScrollState) return;

        lastHeaderScrollState = isScrolled;

        siteHeader.classList.toggle("scrolled", isScrolled);
    };

    window.addEventListener("scroll", handleHeaderScroll, {
        passive: true
    });

    handleHeaderScroll();


    /* =====================================================
       MOBILE NAVIGATION
    ===================================================== */

    const isMobileMenuOpen = () => {
        return Boolean(
            mobileNavigation &&
            mobileNavigation.classList.contains("active")
        );
    };

    const openMobileMenu = () => {
        if (!menuToggle || !mobileNavigation) return;

        mobileNavigation.classList.add("active");
        menuToggle.classList.add("active");

        menuToggle.setAttribute("aria-expanded", "true");
        menuToggle.setAttribute(
            "aria-label",
            "Close navigation menu"
        );

        document.body.classList.add("menu-open");
    };

    const closeMobileMenu = (restoreFocus = false) => {
        if (!menuToggle || !mobileNavigation) return;

        mobileNavigation.classList.remove("active");
        menuToggle.classList.remove("active");

        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute(
            "aria-label",
            "Open navigation menu"
        );

        document.body.classList.remove("menu-open");

        if (restoreFocus) {
            menuToggle.focus();
        }
    };

    if (menuToggle && mobileNavigation) {

        menuToggle.setAttribute("aria-expanded", "false");

        menuToggle.addEventListener("click", () => {
            if (isMobileMenuOpen()) {
                closeMobileMenu();
            } else {
                openMobileMenu();
            }
        });

        const mobileLinks = mobileNavigation.querySelectorAll("a");

        mobileLinks.forEach((link) => {
            link.addEventListener("click", () => {
                closeMobileMenu();
            });
        });

        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape" && isMobileMenuOpen()) {
                closeMobileMenu(true);
            }
        });

        document.addEventListener("click", (event) => {
            if (!isMobileMenuOpen()) return;

            const clickedInsideMenu =
                mobileNavigation.contains(event.target);

            const clickedMenuButton =
                menuToggle.contains(event.target);

            if (!clickedInsideMenu && !clickedMenuButton) {
                closeMobileMenu();
            }
        });

        window.addEventListener("resize", () => {
            if (window.innerWidth > 900 && isMobileMenuOpen()) {
                closeMobileMenu();
            }
        });
    }


    /* =====================================================
       SCROLL REVEAL ANIMATIONS
    ===================================================== */

    if (reducedMotion) {

        revealElements.forEach((element) => {
            element.classList.add("active");
        });

    } else if ("IntersectionObserver" in window) {

        const revealObserver = new IntersectionObserver(
            (entries, observer) => {

                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;

                    entry.target.classList.add("active");

                    observer.unobserve(entry.target);
                });

            },
            {
                threshold: 0.12,
                rootMargin: "0px 0px -50px 0px"
            }
        );

        revealElements.forEach((element) => {
            revealObserver.observe(element);
        });

    } else {

        revealElements.forEach((element) => {
            element.classList.add("active");
        });
    }


    /* =====================================================
       STAGGERED TEAM CARD REVEALS
    ===================================================== */

    const teamCardGroups = document.querySelectorAll(
        ".team-grid, .team-members, .members-grid"
    );

    teamCardGroups.forEach((group) => {

        const cards = group.querySelectorAll(
            ".team-card, .member-card, .team-member"
        );

        cards.forEach((card, index) => {

            if (!reducedMotion) {
                const delay = Math.min(index * 90, 450);

                card.style.setProperty(
                    "--team-reveal-delay",
                    `${delay}ms`
                );
            }
        });
    });


    /* =====================================================
       LOAD TEAM MEMBERS FROM THE BACKEND
    ===================================================== */

    // Local development API.
    // Change this before deploying the frontend to production.
    const TEAM_API_URL = "http://127.0.0.1:5000/api/team";

    const teamGrid = document.querySelector(".team-grid");


    /* =====================================================
       DISPLAY A MESSAGE INSIDE THE TEAM GRID
    ===================================================== */

    const showTeamGridMessage = (message) => {
        if (!teamGrid) return;

        const messageElement = document.createElement("p");

        messageElement.textContent = message;
        messageElement.style.gridColumn = "1 / -1";
        messageElement.style.textAlign = "center";
        messageElement.style.padding = "30px 20px";

        teamGrid.replaceChildren(messageElement);
    };


    /* =====================================================
       GENERATE INITIALS FOR PROFILE PLACEHOLDERS
    ===================================================== */

    const getInitials = (name) => {
        return String(name || "")
            .trim()
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part.charAt(0).toUpperCase())
            .join("") || "OG";
    };


    /* =====================================================
       VALIDATE PROFILE LINKS
    ===================================================== */

    const getSafeProfileUrl = (value) => {
        if (typeof value !== "string" || !value.trim()) {
            return "";
        }

        try {
            const url = new URL(
                value.trim(),
                window.location.origin
            );

            if (
                url.protocol === "http:" ||
                url.protocol === "https:"
            ) {
                return url.href;
            }

        } catch (error) {
            // Ignore malformed profile URLs.
        }

        return "";
    };


    /* =====================================================
       CREATE A TEAM MEMBER CARD
    ===================================================== */

    const createTeamCard = (member, index) => {

        const name = String(
            member.name || "Team Member"
        ).trim();

        const designation = String(
            member.designation || ""
        ).trim();

        const bio = String(
            member.bio || ""
        ).trim();

        const profileUrl = getSafeProfileUrl(
            member.profile_link
        );

        // Prefer the signed Supabase URL.
        // image_url may contain only a private storage path.
        const imageUrl =
            typeof member.image_access_url === "string" &&
            member.image_access_url.trim()
                ? member.image_access_url.trim()
                : (
                    typeof member.image_url === "string" &&
                    /^https?:\/\//i.test(member.image_url.trim())
                        ? member.image_url.trim()
                        : ""
                );


        /* CARD */

        const card = document.createElement("article");

        card.className = "team-card reveal active";

        if (!reducedMotion) {
            card.style.setProperty(
                "--team-reveal-delay",
                `${Math.min(index * 90, 450)}ms`
            );
        }


        /* IMAGE CONTAINER */

        const imageContainer = document.createElement("div");

        imageContainer.className = "member-image";


        /* IMAGE PLACEHOLDER */

        const placeholder = document.createElement("div");

        placeholder.className = "image-placeholder";

        const initials = document.createElement("span");

        initials.textContent = getInitials(name);

        placeholder.appendChild(initials);

        imageContainer.appendChild(placeholder);


        /* UPLOADED PROFILE IMAGE */

        if (imageUrl) {

            const image = document.createElement("img");

            image.src = imageUrl;
            image.alt = name;
            image.loading = "lazy";

            // Place the image above the placeholder while
            // keeping the member number visible.
            image.style.position = "absolute";
            image.style.inset = "0";
            image.style.zIndex = "1";

            image.addEventListener(
                "load",
                () => {
                    placeholder.style.display = "none";
                },
                { once: true }
            );

            image.addEventListener(
                "error",
                () => {
                    image.remove();
                },
                { once: true }
            );

            imageContainer.appendChild(image);
        }


        /* MEMBER NUMBER */

        const number = document.createElement("div");

        number.className = "member-number";

        number.textContent = String(index + 1).padStart(2, "0");

        number.style.zIndex = "2";

        imageContainer.appendChild(number);


        /* MEMBER CONTENT */

        const content = document.createElement("div");

        content.className = "member-content";


        /* DESIGNATION */

        const role = document.createElement("div");

        role.className = "member-role";

        role.textContent = designation;

        content.appendChild(role);


        /* NAME */

        const heading = document.createElement("h3");

        heading.textContent = name;

        content.appendChild(heading);


        /* BIOGRAPHY */

        const biography = document.createElement("p");

        biography.textContent = bio;

        content.appendChild(biography);


        /* PROFILE LINK */

        if (profileUrl) {

            const profileLink = document.createElement("a");

            profileLink.className = "member-link";
            profileLink.href = profileUrl;
            profileLink.target = "_blank";
            profileLink.rel = "noopener noreferrer";

            profileLink.append("View Profile ");

            const arrow = document.createElement("span");

            arrow.textContent = "→";

            profileLink.appendChild(arrow);

            content.appendChild(profileLink);
        }


        /* ASSEMBLE CARD */

        card.append(imageContainer, content);

        return card;
    };


    /* =====================================================
       FETCH TEAM MEMBERS
    ===================================================== */

    const loadTeamMembers = async () => {

        if (!teamGrid) return;

        try {

            const response = await fetch(TEAM_API_URL, {
                method: "GET",
                headers: {
                    Accept: "application/json"
                }
            });

            if (!response.ok) {
                throw new Error(
                    `Team API returned HTTP ${response.status}`
                );
            }

            const payload = await response.json();

            // Support either a direct array or a response
            // containing a data/value array.
            let members = null;

            if (Array.isArray(payload)) {

                members = payload;

            } else if (
                payload &&
                Array.isArray(payload.data)
            ) {

                members = payload.data;

            } else if (
                payload &&
                Array.isArray(payload.value)
            ) {

                members = payload.value;
            }

            if (!members) {
                throw new Error(
                    "The Team API response was not a list."
                );
            }


            /* EMPTY RESULT */

            if (members.length === 0) {

                showTeamGridMessage(
                    "No team members are available yet."
                );

                return;
            }


            /* BUILD CARDS */

            const cards = members.map((member, index) => {
                return createTeamCard(member, index);
            });


            /* REPLACE THE HARDCODED SAMPLE CARDS */

            teamGrid.replaceChildren(...cards);

        } catch (error) {

            console.error(
                "Unable to load Team members:",
                error
            );

            showTeamGridMessage(
                "Team members could not be loaded right now. Please try again later."
            );
        }
    };

    loadTeamMembers();


    /* =====================================================
       SMOOTH ANCHOR SCROLLING
    ===================================================== */

    const anchorLinks = document.querySelectorAll(
        'a[href^="#"]'
    );

    anchorLinks.forEach((link) => {

        link.addEventListener("click", (event) => {

            const targetId = link.getAttribute("href");

            if (!targetId || targetId === "#") return;

            let target;

            try {
                target = document.querySelector(targetId);
            } catch (error) {
                return;
            }

            if (!target) return;

            event.preventDefault();

            const headerHeight = siteHeader
                ? siteHeader.offsetHeight
                : 0;

            const targetPosition =
                target.getBoundingClientRect().top +
                window.scrollY -
                headerHeight -
                20;

            window.scrollTo({
                top: Math.max(0, targetPosition),
                behavior: reducedMotion ? "auto" : "smooth"
            });

        });
    });


    /* =====================================================
       INTERACTIVE CARD KEYBOARD SUPPORT
    ===================================================== */

    const interactiveCards = document.querySelectorAll(
        ".team-card, .member-card, .team-member"
    );

    interactiveCards.forEach((card) => {

        const hasInteractiveElement = card.querySelector(
            "a, button, input, select, textarea, [tabindex]"
        );

        if (hasInteractiveElement) return;

        // Existing links and buttons retain their own behavior.
    });


    /* =====================================================
       RESIZE HANDLING
    ===================================================== */

    let resizeTimer;

    window.addEventListener("resize", () => {

        window.clearTimeout(resizeTimer);

        resizeTimer = window.setTimeout(() => {
            handleHeaderScroll();
        }, 150);

    });


    /* =====================================================
       INITIAL PAGE STATE
    ===================================================== */

    handleHeaderScroll();

});