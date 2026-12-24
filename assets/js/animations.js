(() => {
  // src/js/animations/magic-cursor/class-magic-cursor.js
  var MagicCursor = class {
    constructor(rootEl) {
      this.root = rootEl;
      this.isVisible = false;
      this.showTimer = null;
      this.onMove = this.onMove.bind(this);
      this.onLeaveWindow = this.onLeaveWindow.bind(this);
      gsap.set(this.root, { xPercent: -50, yPercent: -50 });
      this.xTo = gsap.quickTo(this.root, "x", { duration: 0.25, ease: "power2.out" });
      this.yTo = gsap.quickTo(this.root, "y", { duration: 0.25, ease: "power2.out" });
      this.enableMouseTracking();
    }
    /*-------------------------------------------------------
    Core movement
    -------------------------------------------------------*/
    enableMouseTracking() {
      window.addEventListener("mousemove", this.onMove, { passive: true });
      document.documentElement.addEventListener("mouseleave", this.onLeaveWindow);
    }
    onMove(e) {
      this.xTo(e.clientX);
      this.yTo(e.clientY);
      if (this.isVisible || this.showTimer) {
        return;
      }
      this.showTimer = setTimeout(() => {
        this.root.classList.add("is-active");
        this.isVisible = true;
        this.showTimer = null;
      }, 250);
    }
    onLeaveWindow() {
      clearTimeout(this.showTimer);
      this.showTimer = null;
      this.isVisible = false;
      this.root.classList.remove("is-active");
    }
    destroy() {
      window.removeEventListener("mousemove", this.onMove);
      document.documentElement.removeEventListener("mouseleave", this.onLeaveWindow);
      clearTimeout(this.showTimer);
      gsap.killTweensOf(this.root);
      gsap.set(this.root, { clearProps: "all" });
      this.setLabel();
      this.root.classList.remove("is-active", "state--blurred");
      this.isVisible = false;
    }
    /*-------------------------------------------------------
    Inner labels
    -------------------------------------------------------*/
    setLabel(content = null) {
      this.root.querySelector(".magic-cursor__label")?.remove();
      if (!content) {
        return;
      }
      const inner = document.createElement("div");
      inner.className = "magic-cursor__label";
      inner.textContent = content;
      this.root.appendChild(inner);
    }
    /*-------------------------------------------------------
    Animations (pulse, expand, etc.)
    -------------------------------------------------------*/
    expand(from = 0.1, to = 0.8) {
      gsap.fromTo(this.root, {
        scale: from
      }, {
        scale: to,
        autoAlpha: 0.07,
        duration: 0.25,
        ease: gsap.defaults().ease,
        overwrite: "auto"
      });
    }
    pulse(from = 0.8, to = 0.6) {
      gsap.fromTo(this.root, {
        scale: from
      }, {
        scale: to,
        duration: 0.05,
        yoyo: true,
        repeat: 1,
        ease: "none",
        overwrite: "auto"
      });
    }
    hide(from = 0.1, to = 0.3) {
      gsap.fromTo(this.root, {
        scale: from
      }, {
        scale: to,
        autoAlpha: 0,
        duration: 0.25,
        ease: gsap.defaults().ease,
        overwrite: "auto"
      });
    }
    thumbnail(from = 0.1, to = 1) {
      const label = window.wp?.i18n ? wp.i18n.__("[ Open ]", "mroya-personal") : "[ Open ]";
      this.setLabel(label);
      gsap.fromTo(this.root, {
        scale: from
      }, {
        scale: to,
        backgroundColor: "rgba(0, 0, 0, 0.3)",
        duration: 0.25,
        ease: gsap.defaults().ease,
        overwrite: "auto"
      });
    }
    reset() {
      this.setLabel();
      gsap.to(this.root, {
        scale: 0.1,
        backgroundColor: "var(--wp--custom--color--cursor)",
        autoAlpha: 1,
        duration: 0.25,
        ease: gsap.defaults().ease,
        overwrite: "auto"
      });
    }
    /*-------------------------------------------------------
    State helpers
    -------------------------------------------------------*/
    addState(state) {
      this.root.classList.add(`state--${state}`);
    }
    removeState(state) {
      this.root.classList.remove(`state--${state}`);
    }
  };

  // src/js/animations/magic-cursor/index.js
  var SELECTOR_THUMBNAIL = ".wp-block-post-featured-image a";
  var SELECTOR_HIDE = "button, input, textarea, .wp-block-button:not(.is-style-more-3):not(.is-style-more-4) a, .comment-reply-link, .post-page-numbers, .wp-block-query-pagination a";
  var SELECTOR_LINK = "a:not(.comment-reply-link):not(.post-page-numbers)";
  var SELECTOR_LINK_EXCLUDED = ".wp-block-post-featured-image, .wp-block-button:not(.is-style-more-3):not(.is-style-more-4), .wp-block-query-pagination";
  function initMagicCursor() {
    const el = document.querySelector(".magic-cursor");
    if (!el) {
      return;
    }
    const mm = gsap.matchMedia();
    mm.add(
      "(min-width: 960px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
      () => {
        const cursor = new MagicCursor(el);
        const unbind = bindMagicCursorEvents(cursor);
        return () => {
          unbind();
          cursor.destroy();
        };
      }
    );
  }
  function resolveTarget(node) {
    if (!(node instanceof Element)) {
      return null;
    }
    const thumbnail = node.closest(SELECTOR_THUMBNAIL);
    if (thumbnail) {
      return { type: "thumbnail", el: thumbnail };
    }
    const hide = node.closest(SELECTOR_HIDE);
    if (hide) {
      return { type: "hide", el: hide };
    }
    const link = node.closest(SELECTOR_LINK);
    if (link && !link.closest(SELECTOR_LINK_EXCLUDED)) {
      return { type: "link", el: link };
    }
    return null;
  }
  function bindMagicCursorEvents(cursor) {
    let current = null;
    const enter = ({ type }) => {
      if (type === "thumbnail") {
        cursor.thumbnail();
        cursor.addState("blurred");
      } else if (type === "hide") {
        cursor.hide();
      } else {
        cursor.expand();
      }
    };
    const leave = ({ type }) => {
      cursor.reset();
      if (type === "thumbnail") {
        cursor.removeState("blurred");
      }
    };
    const update = (next) => {
      if (current?.el === next?.el) {
        return;
      }
      if (current) {
        leave(current);
      }
      if (next) {
        enter(next);
      }
      current = next;
    };
    const onOver = (e) => update(resolveTarget(e.target));
    const onOut = (e) => {
      if (!e.relatedTarget) {
        update(null);
      }
    };
    const onClick = () => {
      if (current?.type === "link") {
        cursor.pulse();
      }
      if (current?.type === "thumbnail") {
        cursor.pulse(1, 0.8);
      }
    };
    document.addEventListener("mouseover", onOver);
    document.addEventListener("mouseout", onOut);
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("mouseover", onOver);
      document.removeEventListener("mouseout", onOut);
      document.removeEventListener("click", onClick);
      current = null;
    };
  }

  // src/js/animations/header.js
  function headerAnimations() {
    const header = document.querySelector(".header--default");
    if (!header) {
      return;
    }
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
    if (footer) {
      gsap.effects.fadeInUp(footer, {
        yPercent: 30,
        delay: 0.3
      });
    }
  }

  // src/js/animations/error-404.js
  function error404Animations() {
    if (!document.body.classList.contains("error404")) {
      return;
    }
    const target = document.querySelector(".error404 main > .wp-block-group");
    if (target) {
      gsap.effects.fadeInUp(target, {
        delay: 0.3
      });
    }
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
    if (!document.body.classList.contains("blog") && !document.body.classList.contains("archive") && !document.body.classList.contains("search")) {
      return;
    }
    const pageHeader = document.querySelector(".page-header");
    const pageHeaderTitle = pageHeader?.querySelector(".page-header__title");
    const pageHeaderDescription = pageHeader?.querySelector(".page-header__description");
    const pageHeaderSearch = pageHeader?.querySelector(".page-header__search");
    const posts = gsap.utils.toArray(".wp-block-post-template.is-layout-grid .wp-block-post");
    const pagination = document.querySelector(".wp-block-query-pagination");
    const noResults = document.querySelector(".wp-block-query-no-results");
    const tl = gsap.timeline({ delay: 0.3 });
    if (pageHeaderTitle) {
      tl.set(pageHeaderTitle, { autoAlpha: 1 });
    }
    if (pageHeaderDescription) {
      tl.set(pageHeaderDescription, { autoAlpha: 1 });
    }
    tl.addLabel("start");
    if (pageHeaderTitle) {
      tl.revealTextLinesMask(pageHeaderTitle);
    }
    if (pageHeaderDescription) {
      tl.revealTextLinesMask(pageHeaderDescription, "<0.42");
    }
    if (pageHeaderSearch) {
      tl.fadeInUp(pageHeaderSearch, "<0.42");
    }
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
    if (pagination) {
      tl.call(animatePagination, [pagination]);
    }
    if (noResults) {
      tl.fadeInUp(noResults);
    }
    function animatePosts(postsElements) {
      gsap.effects.fadeInUpBatch(postsElements);
    }
    function animatePagination(paginationEl) {
      ScrollTrigger.create({
        trigger: paginationEl,
        start: ScrollTrigger.defaults().start,
        toggleActions: "play none none none",
        onEnter: () => {
          gsap.effects.fadeInUp(paginationEl, { yPercent: 80 });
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
      if (pageHeaderTitle) {
        tl.set(pageHeaderTitle, { autoAlpha: 1 });
      }
      if (pageHeaderTitle) {
        tl.revealTextLinesMask(pageHeaderTitle);
      }
      if (columns?.length) {
        tl.fadeInUp(columns, "<0.42");
      }
    });
  }

  // src/js/animations/page-singular.js
  function pageSingular() {
    if (!document.body.classList.contains("wp-singular")) {
      return;
    }
    const entry = document.querySelector(".entry");
    const entryElements = entry?.querySelectorAll(".wp-block-post-title, .entry-meta, .wp-block-post-featured-image, .entry-content, .entry-footer");
    const featuredImg = entry?.querySelector(".wp-block-post-featured-image");
    const img = featuredImg?.querySelector("img");
    const comments = document.querySelector(".wp-block-comments");
    if (img) {
      gsap.effects.parallax(img, {
        parent: featuredImg
      });
    }
    const tl = gsap.timeline({ delay: 0.3 });
    if (entryElements?.length) {
      tl.fadeInUp(entryElements);
    }
    if (comments) {
      tl.call(animateComments, [comments], "<0.7");
    }
    function animateComments(commentsElements) {
      ScrollTrigger.create({
        trigger: commentsElements,
        start: ScrollTrigger.defaults().start,
        toggleActions: "play none none none",
        onEnter: () => {
          gsap.effects.fadeInUp(commentsElements);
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
      if (title) {
        tl.fadeInUp(title);
      }
      if (content) {
        tl.fadeInUp(content, "<0.12");
      }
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
      if (sectionText) {
        gsap.effects.revealTextWords(sectionText);
      }
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionTitle,
          start: ScrollTrigger.defaults().start,
          toggleActions: "play none none none",
          once: true
        }
      });
      if (sectionTitle) {
        tl.fadeInUp(sectionTitle);
      }
      if (sectionText) {
        tl.fadeInUp(sectionText, "<0.12");
      }
      if (skillsBlock) {
        tl.call(animateSkillsBlock, [skillsBlock], "<0.12");
      }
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
      if (skillsTitle) {
        tl.fromTo(skillsTitle, {
          x: "-3rem",
          autoAlpha: 0
        }, {
          x: 0,
          autoAlpha: 1,
          duration: gsap.defaults().duration
        });
      }
      if (skillsItems?.length) {
        tl.fromTo(skillsItems, {
          x: "-3rem",
          autoAlpha: 0
        }, {
          x: 0,
          autoAlpha: 1,
          duration: gsap.defaults().duration,
          stagger: gsap.defaults().stagger
        }, "<0.12");
      }
      if (skillsSeparators?.length) {
        tl.fromTo(skillsSeparators, {
          width: 0
        }, {
          width: "100%",
          duration: gsap.defaults().duration,
          stagger: gsap.defaults().stagger
        }, ">-0.7");
      }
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
      if (sectionTitle) {
        tl.fadeInUp(sectionTitle);
      }
      if (awards?.length) {
        tl.fadeInUp(awards, "<0.12");
      }
      if (sectionText) {
        tl.fadeInUp(sectionText, ">-0.58");
      }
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
        if (!clientsList1 || !clientsList2) {
          return;
        }
        const clients1 = clientsList1.querySelectorAll(".clients-list__item");
        const clients2 = [...clientsList2.querySelectorAll(".clients-list__item")].reverse();
        if (!clients1.length || !clients2.length) {
          return;
        }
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
      if (textPrimary) {
        tl.set(textPrimary, { autoAlpha: 1 });
      }
      if (textSecondary) {
        tl.set(textSecondary, { autoAlpha: 1 });
      }
      if (textPrimary) {
        tl.revealTextLinesMask(textPrimary);
      }
      if (textSecondary) {
        tl.revealTextLinesMask(textSecondary, "<0.42");
      }
      if (button) {
        tl.fadeInUp(button, "<0.12");
      }
    });
  }

  // src/js/animations/section-cover.js
  function sectionCover() {
    const sections = gsap.utils.toArray(".section--cover");
    sections.forEach((section) => {
      const mediaBlock = section.querySelector(".wp-block-cover");
      const media = mediaBlock?.querySelectorAll("img, video");
      if (mediaBlock) {
        gsap.effects.fadeIn(mediaBlock, { delay: 0.3 });
      }
      if (media) {
        gsap.effects.parallax(media, {
          scaleTo: 1,
          parent: mediaBlock
        });
      }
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
      if (blockTitle) {
        tl.set(blockTitle, { autoAlpha: 1 });
      }
      if (blockText) {
        tl.set(blockText, { autoAlpha: 1 });
      }
      if (blockTitle) {
        tl.revealTextLinesMask(blockTitle);
      }
      if (blockText) {
        tl.revealTextLinesMask(blockText, "<0.42");
      }
      if (footerElements) {
        tl.fadeInUp(footerElements, { stagger: 0 }, "<0.12");
      }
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
      if (blockTitle) {
        tl.set(blockTitle, { autoAlpha: 1 });
      }
      if (blockText) {
        tl.set(blockText, { autoAlpha: 1 });
      }
      if (blockTitle) {
        tl.revealTextLinesMask(blockTitle);
      }
      if (blockText) {
        tl.revealTextLinesMask(blockText, "<0.42");
      }
      if (footerElements) {
        tl.fadeInUp(footerElements, { stagger: 0 }, "<0.12");
      }
    });
  }

  // src/js/animations/section-keep-reading.js
  function sectionKeepReading() {
    const sections = gsap.utils.toArray(".section--keep-reading");
    sections.forEach((section) => {
      const sectionHeader = section.querySelector(".section__header");
      const posts = section.querySelectorAll(".wp-block-query .wp-block-post");
      const tl = gsap.timeline({ delay: 0.3 });
      if (sectionHeader) {
        tl.call(animateHeader, [sectionHeader]);
      }
      if (posts?.length) {
        tl.call(animatePosts, [posts], "<0.12");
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
      if (headingText) {
        gsap.effects.revealTextChars(headingText);
      }
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: heading,
          start: ScrollTrigger.defaults().start,
          toggleActions: "play none none none",
          once: true
        }
      });
      if (heading) {
        tl.fadeInUp(heading);
      }
      if (headingIndent) {
        tl.scrambleText(headingIndent, "<");
      }
      if (list1) {
        tl.call(animateList1, [list1], "<");
      }
      if (list2) {
        tl.call(animateList2, [list2], "<0.12");
      }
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
      if (headerTexts?.length) {
        tl.fadeInUp(headerTexts, { stagger: 0 });
      }
      if (servicesList) {
        tl.call(animateServicesList, [servicesList], "<");
      }
    });
    function animateServicesList(servicesList) {
      const items = servicesList.querySelectorAll(".services-list__item");
      const tl = gsap.timeline();
      if (items?.length) {
        items.forEach((item) => {
          tl.call(animateItem, [item], "<0.48");
        });
      }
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
      if (itemTitle) {
        tl.set(itemTitle, { autoAlpha: 1 });
      }
      if (itemDescription) {
        tl.set(itemDescription, { autoAlpha: 1 });
      }
      if (separator) {
        tl.fromTo(separator, {
          width: 0
        }, {
          width: "100%",
          duration: gsap.defaults().duration,
          stagger: gsap.defaults().stagger
        });
      }
      if (itemNumber) {
        tl.fadeInUp(itemNumber, "<0.12");
      }
      if (itemTitle) {
        tl.revealTextLinesMask(itemTitle, "<");
      }
      if (itemDescription) {
        tl.revealTextLinesMask(itemDescription, "<0.24");
      }
      if (itemTags) {
        tl.fadeInUp(itemTags, ">-0.72");
      }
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
      if (headerTexts?.length) {
        tl.fadeInUp(headerTexts, { stagger: 0 });
      }
      if (posts?.length) {
        tl.call(animatePosts, [posts], "<0.12");
      }
      if (noResults) {
        tl.fadeInUp(noResults, "<0.12");
      }
      if (button) {
        tl.fadeInUp(button, "<0.42");
      }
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
      if (sectionHeader) {
        tl.fadeInUp(sectionHeader);
      }
      if (projects?.length) {
        tl.fadeInUp(projects, "<0.12");
      }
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
      if (sectionHeader) {
        tl.call(animateHeader, [sectionHeader]);
      }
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
      if (sectionTitle) {
        tl.fadeInUp(sectionTitle);
      }
      if (testimonialsItems?.length) {
        tl.fadeInUp(testimonialsItems, "<0.12");
      }
    });
  }

  // src/js/animations.js
  var root = document.documentElement;
  var animations = [
    initMagicCursor,
    headerAnimations,
    footerAnimations,
    error404Animations,
    initGallery,
    pageArchive,
    pageContact,
    pageSingular,
    projectDescription,
    scrambleLinks,
    sectionAbout,
    sectionAwards,
    sectionClients,
    sectionContact,
    sectionCover,
    sectionHero,
    sectionHero2,
    sectionKeepReading,
    sectionMission,
    sectionServices,
    sectionRecentProjects,
    sectionRelatedProjects,
    sectionTeam,
    sectionTestimonials
  ];
  function run(fns) {
    fns.forEach((fn) => {
      try {
        fn();
      } catch (error) {
        console.error(error);
        root.classList.remove("has-animations");
      }
    });
  }
  function init() {
    if (!root.classList.contains("has-animations")) {
      return;
    }
    run(animations);
  }
  function whenFontsReady() {
    if (!document.fonts?.ready) {
      return Promise.resolve();
    }
    return Promise.race([
      document.fonts.ready,
      new Promise((resolve) => setTimeout(resolve, 1e3))
    ]);
  }
  function animate() {
    whenFontsReady().then(init);
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", animate);
  } else {
    animate();
  }
  window.addEventListener("load", () => {
    if (window.ScrollTrigger) {
      ScrollTrigger.refresh();
    }
  });
})();
