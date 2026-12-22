(() => {
  // src/js/animations/magic-cursor/class-magic-cursor.js
  var CURSOR_STATES = {
    default: {
      scale: 0.1,
      autoAlpha: 1,
      backgroundColor: "var(--wp--custom--color--cursor)"
    },
    expand: {
      scale: 0.8,
      autoAlpha: 0.07,
      backgroundColor: "var(--wp--custom--color--cursor)"
    },
    hide: {
      scale: 0.3,
      autoAlpha: 0,
      backgroundColor: "var(--wp--custom--color--cursor)"
    },
    thumbnail: {
      scale: 1,
      autoAlpha: 1,
      backgroundColor: "rgba(0, 0, 0, 0.3)"
    }
  };
  var MagicCursor = class {
    constructor(rootEl) {
      this.root = rootEl;
      this.controller = new AbortController();
      this.state = "default";
      this.activated = false;
      this.activationTimer = null;
      gsap.set(this.root, { xPercent: -50, yPercent: -50, scale: CURSOR_STATES.default.scale });
      this.xTo = gsap.quickTo(this.root, "x", { duration: 0.25, ease: "power2.out" });
      this.yTo = gsap.quickTo(this.root, "y", { duration: 0.25, ease: "power2.out" });
      this.enablePointerTracking();
    }
    /*-------------------------------------------------------
    Core movement
    -------------------------------------------------------*/
    enablePointerTracking() {
      const { signal } = this.controller;
      window.addEventListener("pointermove", (e) => {
        if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
        if (!this.activated && !this.activationTimer) {
          gsap.set(this.root, { x: e.clientX, y: e.clientY });
          this.activationTimer = setTimeout(() => {
            this.activationTimer = null;
            this.activated = true;
            this.root.classList.add("is-active");
          }, 250);
        }
        this.xTo(e.clientX);
        this.yTo(e.clientY);
      }, { passive: true, signal });
      const deactivate = () => this.deactivate();
      document.documentElement.addEventListener("pointerleave", deactivate, { signal });
      window.addEventListener("blur", deactivate, { signal });
      window.addEventListener("pointercancel", deactivate, { signal });
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) deactivate();
      }, { signal });
    }
    deactivate() {
      clearTimeout(this.activationTimer);
      this.activationTimer = null;
      this.activated = false;
      this.root.classList.remove("is-active");
      this.setState("default", true);
      this.onDeactivate?.();
    }
    destroy() {
      this.controller.abort();
      clearTimeout(this.activationTimer);
      this.activationTimer = null;
      this.activated = false;
      this.state = "default";
      gsap.killTweensOf(this.root);
      this.setLabel();
      this.root.classList.remove("is-active", "state--blurred");
      gsap.set(this.root, { clearProps: "transform,opacity,visibility,backgroundColor" });
    }
    /*-------------------------------------------------------
    Inner labels
    -------------------------------------------------------*/
    setLabel(content = null) {
      this.root.querySelector(".magic-cursor__label")?.remove();
      if (!content) return;
      const inner = document.createElement("div");
      inner.className = "magic-cursor__label";
      inner.textContent = content;
      this.root.appendChild(inner);
    }
    /*-------------------------------------------------------
    Animations (pulse, expand, etc.)
    -------------------------------------------------------*/
    setState(state, immediate = false) {
      const config = CURSOR_STATES[state] ?? CURSOR_STATES.default;
      this.state = state in CURSOR_STATES ? state : "default";
      this.setLabel(
        this.state === "thumbnail" ? window.wp?.i18n?.__("[ Open ]", "mroya-studio") ?? "[ Open ]" : null
      );
      this.root.classList.toggle("state--blurred", this.state === "thumbnail");
      if (immediate) {
        gsap.killTweensOf(this.root, "scale,autoAlpha,backgroundColor");
        gsap.set(this.root, config);
        return;
      }
      gsap.to(this.root, {
        ...config,
        duration: 0.25,
        ease: gsap.defaults().ease,
        overwrite: "auto"
      });
    }
    expand() {
      this.setState("expand");
    }
    pulse() {
      const target = CURSOR_STATES[this.state].scale * (this.state === "thumbnail" ? 0.8 : 0.75);
      gsap.to(this.root, {
        scale: target,
        duration: 0.05,
        yoyo: true,
        repeat: 1,
        ease: "none",
        overwrite: "auto",
        onComplete: () => {
          gsap.to(this.root, {
            scale: CURSOR_STATES[this.state].scale,
            duration: 0.1,
            ease: gsap.defaults().ease,
            overwrite: "auto"
          });
        }
      });
    }
    hide() {
      this.setState("hide");
    }
    thumbnail() {
      this.setState("thumbnail");
    }
    reset() {
      this.setState("default");
    }
  };

  // src/js/animations/magic-cursor/index.js
  function initMagicCursor() {
    if (!window.gsap?.matchMedia || !window.gsap?.quickTo) return;
    const el = document.querySelector(".magic-cursor");
    if (!el || el.dataset.magicCursorInitialized) return;
    el.dataset.magicCursorInitialized = "true";
    const mm = gsap.matchMedia();
    mm.add("(min-width: 960px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)", () => {
      const cursor = new MagicCursor(el);
      const controller = new AbortController();
      bindMagicCursorEvents(cursor, controller.signal);
      return () => {
        controller.abort();
        cursor.destroy();
      };
    });
  }
  function bindMagicCursorEvents(cursor, signal) {
    const THUMBNAIL_SELECTOR = ".wp-block-post-featured-image a";
    const HIDE_SELECTOR = 'button, input, textarea, select, summary, label, [contenteditable="true"], [role="button"], .wp-block-button:not(.is-style-more-3):not(.is-style-more-4) a, .comment-reply-link, .post-page-numbers, .wp-block-query-pagination a';
    const EXPAND_SELECTOR = "a:not(.comment-reply-link):not(.post-page-numbers)";
    const EXPAND_EXCLUDED = ".wp-block-post-featured-image, .wp-block-button:not(.is-style-more-3):not(.is-style-more-4), .wp-block-query-pagination";
    let current = null;
    cursor.onDeactivate = () => {
      current = null;
    };
    function resolveState(target) {
      if (!target?.closest) return null;
      const thumbnailEl = target.closest(THUMBNAIL_SELECTOR);
      if (thumbnailEl) return { el: thumbnailEl, state: "thumbnail" };
      const hideEl = target.closest(HIDE_SELECTOR);
      if (hideEl) return { el: hideEl, state: "hide" };
      const expandEl = target.closest(EXPAND_SELECTOR);
      if (expandEl && !expandEl.closest(EXPAND_EXCLUDED)) {
        return { el: expandEl, state: "expand" };
      }
      return null;
    }
    document.addEventListener("pointerover", (e) => {
      const next = resolveState(e.target);
      if (next?.el === current?.el && next?.state === current?.state) return;
      current = next;
      if (!next) {
        cursor.reset();
      } else if (next.state === "thumbnail") {
        cursor.thumbnail();
      } else if (next.state === "hide") {
        cursor.hide();
      } else {
        cursor.expand();
      }
    }, { passive: true, signal });
    document.addEventListener("pointerout", (e) => {
      if (!e.relatedTarget && current) {
        current = null;
        cursor.reset();
      }
    }, { passive: true, signal });
    document.addEventListener("click", (e) => {
      const resolved = resolveState(e.target);
      if (resolved && resolved.state !== "hide") {
        cursor.pulse();
      }
    }, { passive: true, signal });
  }

  // src/js/animations/header.js
  function headerAnimations() {
    const header = document.querySelector(".header--default");
    if (!header) return;
    gsap.effects.fadeInDown(header, {
      yPercent: -30,
      delay: 0.3
    });
    const headerHeight = header.offsetHeight / 2;
    const contrastSections = gsap.utils.toArray(".is-style-section-1");
    const largeImages = gsap.utils.toArray(".wp-block-image.alignwide, .wp-block-image.alignfull, .wp-singular .entry-header .wp-block-post-featured-image, .section--cover");
    contrastSections.forEach((section) => {
      ScrollTrigger.create({
        trigger: section,
        start: `top top+=${headerHeight}`,
        end: `bottom top+=${headerHeight}`,
        toggleClass: {
          targets: header,
          className: "has-contrast-links"
        }
      });
    });
    largeImages.forEach((img) => {
      ScrollTrigger.create({
        trigger: img,
        start: `top top+=${headerHeight}`,
        end: `bottom top+=${headerHeight}`,
        toggleClass: {
          targets: header,
          className: "has-white-links"
        }
      });
    });
  }

  // src/js/animations/footer.js
  function footerAnimations() {
    const footer = document.querySelector(".footer--default");
    footer && gsap.effects.fadeInUp(footer, {
      yPercent: 30,
      delay: 0.3
    });
  }

  // src/js/animations/error-404.js
  function error404Animations() {
    if (!document.body.classList.contains("error404")) return;
    const target = document.querySelector(".error404 main > .wp-block-group");
    target && gsap.effects.fadeInUp(target, {
      delay: 0.3
    });
  }

  // src/js/animations/gallery.js
  function initGallery() {
    const galleries = gsap.utils.toArray(".gallery");
    galleries.forEach((gallery) => {
      const elements = gallery.querySelectorAll(".wp-block-image img");
      elements.forEach((el, i) => {
        gsap.to(
          el,
          {
            autoAlpha: 1,
            duration: gsap.defaults().duration,
            delay: i * gsap.defaults().stagger,
            ease: "power2.inOut",
            scrollTrigger: {
              trigger: el,
              start: ScrollTrigger.defaults().start,
              toggleActions: "play none none none"
            }
          }
        );
      });
    });
  }

  // src/js/animations/page-archive.js
  function pageArchive() {
    if (!document.body.classList.contains("blog") && !document.body.classList.contains("archive") && !document.body.classList.contains("search")) return;
    const pageHeader = document.querySelector(".page-header");
    const pageHeaderTitle = pageHeader?.querySelector(".page-header__title");
    const pageHeaderDescription = pageHeader?.querySelector(".page-header__description");
    const pageHeaderSearch = pageHeader?.querySelector(".page-header__search");
    const posts = gsap.utils.toArray(".wp-block-post-template.is-layout-grid .wp-block-post");
    const pagination = document.querySelector(".wp-block-query-pagination");
    const noResults = document.querySelector(".wp-block-query-no-results");
    const tl = gsap.timeline({ delay: 0.3 });
    pageHeaderTitle && tl.set(pageHeaderTitle, { autoAlpha: 1 });
    pageHeaderDescription && tl.set(pageHeaderDescription, { autoAlpha: 1 });
    tl.addLabel("start");
    pageHeaderTitle && tl.revealTextLinesMask(pageHeaderTitle);
    pageHeaderDescription && tl.revealTextLinesMask(pageHeaderDescription, "<0.42");
    pageHeaderSearch && tl.fadeInUp(pageHeaderSearch, "<0.42");
    if (posts?.length) {
      tl.call(() => {
        const event = new CustomEvent("archivePostsAnimation", {
          cancelable: true,
          detail: {
            posts
          }
        });
        const prevented = !document.dispatchEvent(event);
        if (!prevented) {
          animatePosts(posts);
        }
      }, [], "start+=0.24");
    }
    pagination && tl.call(animatePagination, [pagination]);
    noResults && tl.fadeInUp(noResults);
    function animatePosts(posts2) {
      gsap.effects.fadeInUpBatch(posts2);
    }
    function animatePagination(pagination2) {
      ScrollTrigger.create({
        trigger: pagination2,
        start: ScrollTrigger.defaults().start,
        toggleActions: "play none none none",
        onEnter: () => {
          gsap.effects.fadeInUp(pagination2, { yPercent: 80 });
        },
        once: true
      });
    }
  }

  // src/js/animations/page-contact.js
  function pageContact() {
    const pages = gsap.utils.toArray(".page--contact");
    pages.forEach((page) => {
      const pageHeader = page.querySelector(".page__header");
      const pageHeaderTitle = pageHeader?.querySelector(".wp-block-heading");
      const columns = page.querySelectorAll(".column--left, .column--right");
      const tl = gsap.timeline({ delay: 0.3 });
      pageHeaderTitle && tl.set(pageHeaderTitle, { autoAlpha: 1 });
      pageHeaderTitle && tl.revealTextLinesMask(pageHeaderTitle);
      columns?.length && tl.fadeInUp(columns, "<0.42");
    });
  }

  // src/js/animations/page-singular.js
  function pageSingular() {
    if (!document.body.classList.contains("wp-singular")) return;
    const entry = document.querySelector(".entry");
    const entryElements = entry?.querySelectorAll(".wp-block-post-title, .entry-meta, .wp-block-post-featured-image, .entry-content, .entry-footer");
    const featuredImg = entry?.querySelector(".wp-block-post-featured-image");
    const img = featuredImg?.querySelector("img");
    const comments = document.querySelector(".wp-block-comments");
    img && gsap.effects.parallax(img, {
      parent: featuredImg
    });
    const tl = gsap.timeline({ delay: 0.3 });
    entryElements?.length && tl.fadeInUp(entryElements);
    comments && tl.call(animateComments, [comments], "<0.7");
    function animateComments(comments2) {
      ScrollTrigger.create({
        trigger: comments2,
        start: ScrollTrigger.defaults().start,
        toggleActions: "play none none none",
        onEnter: () => {
          gsap.effects.fadeInUp(comments2);
        },
        once: true
      });
    }
  }

  // src/js/animations/project-description.js
  function projectDescription() {
    const descriptions = gsap.utils.toArray(".project-description");
    descriptions.forEach((description) => {
      const title = description.querySelector(".project-description__header .wp-block-heading");
      const content = description.querySelectorAll(".project-description__content > *");
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: description,
          start: ScrollTrigger.defaults().start,
          toggleActions: "play none none none",
          once: true
        }
      });
      title && tl.fadeInUp(title);
      content && tl.fadeInUp(content, "<0.12");
    });
  }

  // src/js/animations/scramble-links.js
  function scrambleLinks() {
    const links = gsap.utils.toArray(".wp-block-post-terms a, .wp-block-post-date a, .wp-block-button.is-style-down a, .wp-block-button.is-style-more-3 a, .wp-block-comment-date a, .wp-block-comment-edit-link a");
    const scramble = (event) => {
      gsap.effects.scrambleText(event.target);
    };
    for (const link of links) {
      link.addEventListener("pointerenter", scramble);
    }
  }

  // src/js/animations/section-about.js
  function sectionAbout() {
    const sections = gsap.utils.toArray(".section--about");
    sections.forEach((section) => {
      const sectionTitle = section.querySelector(".section__header .wp-block-heading");
      const sectionText = section.querySelector(".section__text");
      const skillsBlock = section.querySelector(".block--skills");
      sectionText && gsap.effects.revealTextWords(sectionText);
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionTitle,
          start: ScrollTrigger.defaults().start,
          toggleActions: "play none none none",
          once: true
        }
      });
      sectionTitle && tl.fadeInUp(sectionTitle);
      sectionText && tl.fadeInUp(sectionText, "<0.12");
      skillsBlock && tl.call(animateSkillsBlock, [skillsBlock], "<0.12");
    });
    function animateSkillsBlock(skillsBlock) {
      const skillsTitle = skillsBlock.querySelector(".wp-block-heading");
      const skillsItems = skillsBlock.querySelectorAll(".skills-list__item");
      const skillsSeparators = skillsBlock.querySelectorAll(".skills-list__separator");
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: skillsBlock,
          start: ScrollTrigger.defaults().start,
          toggleActions: "play none none none",
          once: true
        }
      });
      skillsTitle && tl.fromTo(skillsTitle, {
        x: "-3rem",
        autoAlpha: 0
      }, {
        x: 0,
        autoAlpha: 1,
        duration: gsap.defaults().duration
      });
      skillsItems?.length && tl.fromTo(skillsItems, {
        x: "-3rem",
        autoAlpha: 0
      }, {
        x: 0,
        autoAlpha: 1,
        duration: gsap.defaults().duration,
        stagger: gsap.defaults().stagger
      }, "<0.12");
      skillsSeparators?.length && tl.fromTo(skillsSeparators, {
        width: 0
      }, {
        width: "100%",
        duration: gsap.defaults().duration,
        stagger: gsap.defaults().stagger
      }, ">-0.7");
    }
  }

  // src/js/animations/section-awards.js
  function sectionAwards() {
    const sections = gsap.utils.toArray(".section--awards");
    sections.forEach((section) => {
      const sectionTitle = section.querySelector(".section__header .wp-block-heading");
      const awardsBlock = section.querySelector(".block--awards");
      const awards = awardsBlock?.children;
      const sectionText = section.querySelector(".section__footer .section__text");
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionTitle,
          start: ScrollTrigger.defaults().start,
          toggleActions: "play none none none",
          once: true
        }
      });
      sectionTitle && tl.fadeInUp(sectionTitle);
      awards?.length && tl.fadeInUp(awards, "<0.12");
      sectionText && tl.fadeInUp(sectionText, ">-0.58");
    });
  }

  // src/js/animations/section-clients.js
  function sectionClients() {
    const sections = gsap.utils.toArray(".section--clients");
    sections.forEach((section, sectionIndex) => {
      const heading = section.querySelector(".section__header .wp-block-heading");
      const clientsList1 = section.querySelector(".clients-list--1");
      const clientsList2 = section.querySelector(".clients-list--2");
      if (heading) {
        ScrollTrigger.create({
          trigger: heading,
          start: ScrollTrigger.defaults().start,
          toggleActions: "play none none none",
          onEnter: () => {
            gsap.effects.fadeInUp(heading, {
              yPercent: 100
            });
          },
          once: true
        });
      }
      const initClientListAnimations = () => {
        if (!clientsList1 || !clientsList2) return;
        const clients1 = clientsList1.querySelectorAll(".clients-list__item");
        const clients2 = [...clientsList2.querySelectorAll(".clients-list__item")].reverse();
        if (!clients1.length || !clients2.length) return;
        const contentWidth = section.querySelector(".section__content").getBoundingClientRect().width;
        const list1Width = clientsList1.getBoundingClientRect().width;
        const list2Width = clientsList2.getBoundingClientRect().width;
        ScrollTrigger.getById(`clientsList1Scroll-${sectionIndex}`)?.kill();
        ScrollTrigger.getById(`clientsList2Scroll-${sectionIndex}`)?.kill();
        gsap.fromTo(
          clients1,
          {
            xPercent: 25,
            autoAlpha: 0
          },
          {
            xPercent: 0,
            autoAlpha: 1,
            duration: 0.7,
            stagger: 0.12,
            scrollTrigger: {
              trigger: clientsList1,
              start: "top 85%",
              toggleActions: "play none none none"
            },
            onStart: () => {
              gsap.fromTo(
                clientsList1,
                {
                  x: 0
                },
                {
                  x: -(list1Width - contentWidth),
                  ease: "none",
                  scrollTrigger: {
                    id: `clientsList1Scroll-${sectionIndex}`,
                    trigger: clientsList1,
                    start: "top bottom",
                    end: "bottom top",
                    scrub: true
                  }
                }
              );
            }
          }
        );
        gsap.fromTo(
          clients2,
          {
            xPercent: -25,
            autoAlpha: 0
          },
          {
            xPercent: 0,
            autoAlpha: 1,
            duration: 0.7,
            stagger: 0.12,
            scrollTrigger: {
              trigger: clientsList2,
              start: "top 85%",
              toggleActions: "play none none none"
            },
            onStart: () => {
              gsap.fromTo(
                clientsList2,
                {
                  x: 0
                },
                {
                  x: list2Width - contentWidth,
                  ease: "none",
                  scrollTrigger: {
                    id: `clientsList2Scroll-${sectionIndex}`,
                    trigger: clientsList2,
                    start: "top bottom",
                    end: "bottom top",
                    scrub: true
                  }
                }
              );
            }
          }
        );
      };
      initClientListAnimations();
      window.addEventListener("resize", () => {
        initClientListAnimations();
        ScrollTrigger.refresh();
      });
    });
  }

  // src/js/animations/section-contact.js
  function sectionContact() {
    const sections = gsap.utils.toArray(".section--contact");
    sections.forEach((section) => {
      const textPrimary = section.querySelector(".text--primary");
      const textSecondary = section.querySelector(".text--secondary");
      const button = section.querySelector(".wp-block-buttons");
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: textPrimary,
          start: ScrollTrigger.defaults().start,
          toggleActions: "play none none none",
          once: true
        }
      });
      textPrimary && tl.set(textPrimary, { autoAlpha: 1 });
      textSecondary && tl.set(textSecondary, { autoAlpha: 1 });
      textPrimary && tl.revealTextLinesMask(textPrimary);
      textSecondary && tl.revealTextLinesMask(textSecondary, "<0.42");
      button && tl.fadeInUp(button, "<0.12");
    });
  }

  // src/js/animations/section-cover.js
  function sectionCover() {
    const sections = gsap.utils.toArray(".section--cover");
    sections.forEach((section) => {
      const mediaBlock = section.querySelector(".wp-block-cover");
      const media = mediaBlock?.querySelectorAll("img, video");
      mediaBlock && gsap.effects.fadeIn(mediaBlock, { delay: 0.3 });
      media && gsap.effects.parallax(media, {
        scaleTo: 1,
        parent: mediaBlock
      });
    });
  }

  // src/js/animations/section-hero.js
  function sectionHero() {
    const sections = gsap.utils.toArray(".section--hero");
    sections.forEach((section) => {
      const blockTitle = section.querySelector(".section__block .wp-block-heading");
      const blockText = section.querySelector(".section__block p");
      const footerElements = section.querySelectorAll(".section__footer .wp-block-buttons, .section__footer p");
      const tl = gsap.timeline({ delay: 0.3 });
      blockTitle && tl.set(blockTitle, { autoAlpha: 1 });
      blockText && tl.set(blockText, { autoAlpha: 1 });
      blockTitle && tl.revealTextLinesMask(blockTitle);
      blockText && tl.revealTextLinesMask(blockText, "<0.42");
      footerElements && tl.fadeInUp(footerElements, { stagger: 0 }, "<0.12");
    });
  }

  // src/js/animations/section-hero-2.js
  function sectionHero2() {
    const sections = gsap.utils.toArray(".section--hero-2");
    sections.forEach((section) => {
      const blockTitle = section.querySelector(".section__block .wp-block-heading");
      const blockText = section.querySelector(".section__block p");
      const footerElements = section.querySelectorAll(".section__footer .wp-block-buttons, .section__footer p");
      const tl = gsap.timeline({ delay: 0.3 });
      blockTitle && tl.set(blockTitle, { autoAlpha: 1 });
      blockText && tl.set(blockText, { autoAlpha: 1 });
      blockTitle && tl.revealTextLinesMask(blockTitle);
      blockText && tl.revealTextLinesMask(blockText, "<0.42");
      footerElements && tl.fadeInUp(footerElements, { stagger: 0 }, "<0.12");
    });
  }

  // src/js/animations/section-keep-reading.js
  function sectionKeepReading() {
    const sections = gsap.utils.toArray(".section--keep-reading");
    sections.forEach((section) => {
      const sectionHeader = section.querySelector(".section__header");
      const posts = section.querySelectorAll(".wp-block-query .wp-block-post");
      const tl = gsap.timeline({ delay: 0.3 });
      sectionHeader && tl.call(animateHeader, [sectionHeader]);
      posts?.length && tl.call(animatePosts, [posts], "<0.12");
    });
    function animateHeader(sectionHeader) {
      ScrollTrigger.create({
        trigger: sectionHeader,
        start: ScrollTrigger.defaults().start,
        toggleActions: "play none none none",
        onEnter: () => {
          gsap.effects.fadeInUp(sectionHeader);
        },
        once: true
      });
    }
    function animatePosts(posts) {
      ScrollTrigger.create({
        trigger: posts,
        start: ScrollTrigger.defaults().start,
        toggleActions: "play none none none",
        onEnter: () => {
          gsap.effects.fadeInUp(posts);
        },
        once: true
      });
    }
  }

  // src/js/animations/section-mission.js
  function sectionMission() {
    const sections = gsap.utils.toArray(".section--mission");
    sections.forEach((section) => {
      const heading = section.querySelector(".section__header .has-span-indent");
      const headingIndent = heading?.querySelector(".indent");
      const headingText = heading?.querySelector(".text");
      const list1 = section.querySelector(".section__content .list--first");
      const list2 = section.querySelector(".section__content .list--second");
      headingText && gsap.effects.revealTextChars(headingText);
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: heading,
          start: ScrollTrigger.defaults().start,
          toggleActions: "play none none none",
          once: true
        }
      });
      heading && tl.fadeInUp(heading);
      headingIndent && tl.scrambleText(headingIndent, "<");
      list1 && tl.call(animateList1, [list1], "<");
      list2 && tl.call(animateList2, [list2], "<0.12");
    });
    function animateList1(list1) {
      gsap.effects.fadeInUp(list1, { clearProps: false });
      gsap.effects.parallax(list1, {
        yFrom: 0,
        yTo: -20,
        scaleFrom: 1,
        scaleTo: 1
      });
    }
    function animateList2(list2) {
      gsap.effects.fadeInUp(list2, { clearProps: false });
      gsap.effects.parallax(list2, {
        yFrom: 0,
        yTo: 20,
        scaleFrom: 1,
        scaleTo: 1
      });
    }
  }

  // src/js/animations/section-services.js
  function sectionServices() {
    const sections = gsap.utils.toArray(".section--services");
    sections.forEach((section) => {
      const headerTexts = section.querySelectorAll(".section__header > *");
      const servicesList = section.querySelector(".services-list");
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: ScrollTrigger.defaults().start,
          toggleActions: "play none none none",
          once: true
        }
      });
      headerTexts?.length && tl.fadeInUp(headerTexts, { stagger: 0 });
      servicesList && tl.call(animateServicesList, [servicesList], "<");
    });
    function animateServicesList(servicesList) {
      const items = servicesList.querySelectorAll(".services-list__item");
      const tl = gsap.timeline();
      items?.length && items.forEach((item) => {
        tl.call(animateItem, [item], "<0.48");
      });
    }
    function animateItem(item) {
      const separator = item.querySelector(".item__separator");
      const itemNumber = item.querySelector(".item__number");
      const itemTitle = item.querySelector(".item__title");
      const itemDescription = item.querySelector(".item__description");
      const itemTags = item.querySelector(".item__tags");
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: item,
          start: ScrollTrigger.defaults().start,
          toggleActions: "play none none none",
          once: true
        }
      });
      itemTitle && tl.set(itemTitle, { autoAlpha: 1 });
      itemDescription && tl.set(itemDescription, { autoAlpha: 1 });
      separator && tl.fromTo(separator, {
        width: 0
      }, {
        width: "100%",
        duration: gsap.defaults().duration,
        stagger: gsap.defaults().stagger
      });
      itemNumber && tl.fadeInUp(itemNumber, "<0.12");
      itemTitle && tl.revealTextLinesMask(itemTitle, "<");
      itemDescription && tl.revealTextLinesMask(itemDescription, "<0.24");
      itemTags && tl.fadeInUp(itemTags, ">-0.72");
    }
  }

  // src/js/animations/section-recent-projects.js
  function sectionRecentProjects() {
    const sections = gsap.utils.toArray(".section--recent-projects");
    sections.forEach((section) => {
      const headerTexts = section.querySelectorAll(".section__header .wp-block-heading, .section__header p");
      const posts = section.querySelectorAll(".wp-block-post-template.is-layout-grid .wp-block-post");
      const noResults = section.querySelector(".wp-block-query-no-results");
      const button = section.querySelector(".section__footer .wp-block-buttons");
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: headerTexts,
          start: ScrollTrigger.defaults().start,
          toggleActions: "play none none none",
          once: true
        }
      });
      headerTexts?.length && tl.fadeInUp(headerTexts, { stagger: 0 });
      posts?.length && tl.call(animatePosts, [posts], "<0.12");
      noResults && tl.fadeInUp(noResults, "<0.12");
      button && tl.fadeInUp(button, "<0.42");
    });
    function animatePosts(posts) {
      gsap.effects.fadeInUpBatch(posts);
    }
  }

  // src/js/animations/section-related-projects.js
  function sectionRelatedProjects() {
    const sections = gsap.utils.toArray(".section--related-projects");
    sections.forEach((section) => {
      const sectionHeader = section?.querySelector(".section__header");
      const projects = section?.querySelectorAll(".wp-block-query .wp-block-post");
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: ScrollTrigger.defaults().start,
          toggleActions: "play none none none",
          once: true
        }
      });
      sectionHeader && tl.fadeInUp(sectionHeader);
      projects?.length && tl.fadeInUp(projects, "<0.12");
    });
  }

  // src/js/animations/section-team.js
  function sectionTeam() {
    const sections = gsap.utils.toArray(".section--team");
    sections.forEach((section) => {
      const sectionHeader = section.querySelector(".section__header");
      const teamBlock = section.querySelector(".team__members");
      const members = teamBlock?.children;
      const tl = gsap.timeline({ delay: 0.3 });
      sectionHeader && tl.call(animateHeader, [sectionHeader]);
      if (teamBlock && members.length) {
        tl.call(animateMembers, [teamBlock, members], "<0.12");
      }
    });
    function animateHeader(sectionHeader) {
      ScrollTrigger.create({
        trigger: sectionHeader,
        start: ScrollTrigger.defaults().start,
        toggleActions: "play none none none",
        onEnter: () => {
          gsap.effects.fadeInUp(sectionHeader);
        },
        once: true
      });
    }
    function animateMembers(teamBlock, members) {
      ScrollTrigger.create({
        trigger: teamBlock,
        start: ScrollTrigger.defaults().start,
        toggleActions: "play none none none",
        onEnter: () => {
          gsap.effects.fadeInUp(members);
        },
        once: true
      });
    }
  }

  // src/js/animations/section-testimonials.js
  function sectionTestimonials() {
    const sections = gsap.utils.toArray(".section--testimonials");
    sections.forEach((section) => {
      const sectionTitle = section.querySelector(".section__header .wp-block-heading");
      const testimonials = section.querySelector(".testimonials");
      const testimonialsItems = testimonials?.children;
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionTitle,
          start: ScrollTrigger.defaults().start,
          toggleActions: "play none none none",
          once: true
        }
      });
      sectionTitle && tl.fadeInUp(sectionTitle);
      testimonialsItems?.length && tl.fadeInUp(testimonialsItems, "<0.12");
    });
  }

  // src/js/animations.js
  function initMagicCursor2() {
    try {
      initMagicCursor();
    } catch (error) {
      console.error(error);
    }
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initMagicCursor2, { once: true });
  } else {
    initMagicCursor2();
  }
  window.addEventListener("load", () => {
    headerAnimations();
    footerAnimations();
    error404Animations();
    initGallery();
    pageArchive();
    pageContact();
    pageSingular();
    projectDescription();
    scrambleLinks();
    sectionAbout();
    sectionAwards();
    sectionClients();
    sectionContact();
    sectionCover();
    sectionHero();
    sectionHero2();
    sectionKeepReading();
    sectionMission();
    sectionServices();
    sectionRecentProjects();
    sectionRelatedProjects();
    sectionTeam();
    sectionTestimonials();
  });
})();
