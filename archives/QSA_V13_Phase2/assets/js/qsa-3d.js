(function () {
  "use strict";

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var isMobile = window.matchMedia && window.matchMedia("(max-width: 720px), (pointer: coarse)").matches;
  var hosts = document.querySelectorAll(".hero-image");
  if (!hosts.length) return;

  hosts.forEach(function (host) {
    host.classList.add("qsa3d");
    host.setAttribute("role", "img");
    host.setAttribute("aria-label", "A 3D sequence moving from a satellite-textured Earth into an electron probability cloud.");
    if (host.dataset.qsa3dReady === "true") return;
    host.dataset.qsa3dReady = "true";

    if (window.THREE) {
      try {
        createThreeScene(host, window.THREE);
        return;
      } catch (error) {
        host.querySelectorAll("canvas").forEach(function (canvas) { canvas.remove(); });
      }
    }
    createCanvasFallback(host);
  });

  function addCaption(host) {
    var existing = host.querySelector(".qsa-scene-caption");
    if (existing) return existing;
    var caption = document.createElement("span");
    caption.className = "qsa-scene-caption";
    caption.setAttribute("aria-hidden", "true");
    caption.textContent = "ENTERING THE QUANTUM FIELD";
    host.appendChild(caption);
    return caption;
  }

  function createThreeScene(host, THREE) {
    var renderer = new THREE.WebGLRenderer({ alpha: true, antialias: !isMobile, powerPreference: "low-power" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.2 : 1.5));
    renderer.setClearColor(0x070d1b, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.domElement.setAttribute("role", "img");
    renderer.domElement.setAttribute("aria-label", "Three dimensional Earth and electron probability cloud");
    host.appendChild(renderer.domElement);
    host.classList.add("qsa3d-ready");
    addCaption(host);

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
    camera.position.set(0, 0, 6.2);
    var art = new THREE.Group();
    scene.add(art);
    var earthGroup = new THREE.Group();
    earthGroup.visible = false;
    scene.add(earthGroup);

    var earthMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.94, metalness: 0.02 });
    var earth = new THREE.Mesh(new THREE.SphereGeometry(1.58, isMobile ? 38 : 64, isMobile ? 26 : 44), earthMaterial);
    earthGroup.add(earth);
    var atmosphere = new THREE.Mesh(
      new THREE.SphereGeometry(1.63, isMobile ? 34 : 56, isMobile ? 22 : 36),
      new THREE.MeshBasicMaterial({ color: 0x63b7ff, side: THREE.BackSide, transparent: true, opacity: 0.24, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    earthGroup.add(atmosphere);
    var earthTexture = new THREE.TextureLoader().load("assets/images/hero/qsa-earth-blue-marble-2k.jpg", function (texture) {
      texture.encoding = THREE.sRGBEncoding;
      texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), isMobile ? 2 : 4);
      earthMaterial.map = texture;
      earthMaterial.needsUpdate = true;
    });
    earthTexture.encoding = THREE.sRGBEncoding;

    scene.add(new THREE.AmbientLight(0x9ab6ff, 0.5));
    var warmKey = new THREE.SpotLight(0xffe2bd, 1.5, 25, Math.PI / 5, 0.8, 1);
    warmKey.position.set(-3.2, 4.8, 5.5);
    scene.add(warmKey);
    var cyanRim = new THREE.PointLight(0x41e7ff, 2.3, 16);
    cyanRim.position.set(3.6, 0.5, 2.1);
    scene.add(cyanRim);
    var violetFill = new THREE.PointLight(0x8972ff, 1.4, 18);
    violetFill.position.set(-3.6, -2.8, -1.5);
    scene.add(violetFill);

    var coreMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x3eabc8, metalness: 0.34, roughness: 0.2, clearcoat: 1,
      clearcoatRoughness: 0.12, emissive: 0x074e6d, emissiveIntensity: 0.46
    });
    var core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.74, 2), coreMaterial);
    art.add(core);
    var innerCore = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.37, 1),
      new THREE.MeshPhysicalMaterial({ color: 0x82d8e5, metalness: 0.18, roughness: 0.12, clearcoat: 1, emissive: 0x146c84, emissiveIntensity: 0.65 })
    );
    art.add(innerCore);
    var wireCore = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.88, 1),
      new THREE.MeshBasicMaterial({ color: 0x7ea9ff, wireframe: true, transparent: true, opacity: 0.23 })
    );
    art.add(wireCore);
    var probabilityCloud = createElectronCloud(THREE, isMobile ? 520 : 1180);
    art.add(probabilityCloud);

    var ringColors = [0x71dfff, 0xa08cff, 0x8de8d2];
    var orbits = [];
    for (var index = 0; index < 3; index++) {
      var orbit = new THREE.Group();
      orbit.rotation.set(index * 0.72 + 0.38, index * 0.67, index * 0.44 - 0.28);
      var ringMaterial = new THREE.MeshPhysicalMaterial({
        color: ringColors[index], metalness: 0.36, roughness: 0.27,
        clearcoat: 1, clearcoatRoughness: 0.14, emissive: ringColors[index], emissiveIntensity: 0.12
      });
      var ring = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.018, 12, 180), ringMaterial);
      orbit.add(ring);
      var electronMaterial = new THREE.MeshPhysicalMaterial({ color: 0xe6fbff, roughness: 0.12, metalness: 0.1, emissive: ringColors[index], emissiveIntensity: 1.35 });
      var electron = new THREE.Mesh(new THREE.SphereGeometry(0.072, 20, 16), electronMaterial);
      electron.position.set(1.55, 0, 0);
      orbit.add(electron);
      var electronGlow = new THREE.PointLight(ringColors[index], 0.65, 2.6);
      electron.add(electronGlow);
      art.add(orbit);
      orbits.push({ group: orbit, electron: electron, speed: index % 2 ? -0.3 : 0.24, phase: index * 2.09 });
    }

    var stars = makeStars(THREE, isMobile ? 260 : 620);
    scene.add(stars);
    var dust = makeStars(THREE, isMobile ? 18 : 42, true);
    scene.add(dust);
    var tunnel = createWarpTunnel(THREE);
    scene.add(tunnel.group);
    var caption = addCaption(host);

    var width = 0;
    var height = 0;
    var visible = true;
    var cinematic = false;
    var time = 0;
    var introStarted = performance.now();
    var entranceState = { progress: 1, tunnelOpacity: 0 };
    var lastTime = 0;
    var dragging = false;
    var lastPointer = [0, 0];
    var dragRotation = [0, 0];
    var pointerTarget = [0, 0];
    var pointer = [0, 0];
    var scrollRotation = 0;
    var resizeObserver;

    function resize() {
      width = Math.max(1, cinematic ? window.innerWidth : host.clientWidth);
      height = Math.max(1, cinematic ? window.innerHeight : host.clientHeight);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    }
    resize();

    var entrance = null;
    if (reduceMotion) {
      caption.textContent = "QUANTUM FIELD / READY";
    }

    function tick(now, deltaMs) {
      if ((!visible && !cinematic) || document.visibilityState === "hidden") return;
      var delta = typeof deltaMs === "number" ? Math.min(deltaMs * 0.001, 0.05) : (lastTime ? Math.min((now - lastTime) * 0.001, 0.05) : 0.016);
      lastTime = now;
      if (!reduceMotion) time += delta;
      if (cinematic && !window.gsap) {
        var linearProgress = Math.min(1, (performance.now() - introStarted) / 3140);
        entranceState.progress = linearProgress < 0.45
          ? 0.56 * Math.pow(linearProgress / 0.45, 1.8)
          : 0.56 + 0.44 * (1 - Math.pow(1 - (linearProgress - 0.45) / 0.55, 2.5));
        entranceState.tunnelOpacity = Math.max(0, 1 - Math.max(0, (linearProgress - 0.48) / 0.52));
        if (linearProgress >= 1) caption.textContent = "QUANTUM FIELD / READY";
      }
      camera.position.z = 28 - (28 - 6.2) * entranceState.progress;
      pointer[0] += (pointerTarget[0] - pointer[0]) * Math.min(1, delta * 4.5);
      pointer[1] += (pointerTarget[1] - pointer[1]) * Math.min(1, delta * 4.5);
      camera.position.x = pointer[0] * 0.18;
      camera.position.y = -pointer[1] * 0.13;
      art.rotation.y = time * 0.13 + dragRotation[0] + pointer[0] * 0.2 + scrollRotation;
      art.rotation.x = -0.12 + Math.sin(time * 0.37) * 0.05 + dragRotation[1] + pointer[1] * 0.12;
      art.visible = entranceState.progress >= 0.5;
      var finalSettle = cinematic ? Math.max(0, Math.min(1, (entranceState.progress - 0.7) / 0.3)) : 0;
      art.scale.setScalar(cinematic ? (isMobile ? 0.34 : 0.52) : 1);
      art.position.x = cinematic && !isMobile ? 2.45 * finalSettle : 0;
      art.position.y = cinematic && isMobile ? 1.24 * finalSettle : 0;
      orbits.forEach(function (item) { item.group.visible = !cinematic; });
      var earthProgress = Math.max(0, Math.min(1, (entranceState.progress - 0.015) / 0.61));
      var earthReveal = Math.sin(earthProgress * Math.PI);
      earthGroup.visible = earthReveal > 0.01;
      earthGroup.scale.setScalar((isMobile ? 3.5 : 4.0) * earthReveal);
      earthGroup.position.y = isMobile ? -0.55 : 0;
      earth.rotation.y = time * 0.075 - 0.35;
      earth.rotation.x = -0.11;
      core.rotation.set(time * 0.17, time * 0.23, time * 0.12);
      innerCore.rotation.set(-time * 0.31, time * 0.2, time * 0.16);
      wireCore.rotation.set(time * 0.11, -time * 0.18, 0);
      probabilityCloud.rotation.set(time * 0.045, -time * 0.065, time * 0.025);
      core.scale.setScalar((0.72 + entranceState.progress * 0.28) + Math.sin(time * 1.38) * 0.035);
      coreMaterial.emissiveIntensity = 0.42 + (Math.sin(time * 1.38) + 1) * 0.12;
      orbits.forEach(function (item) {
        item.group.rotation.z = time * item.speed + item.phase;
      });
      stars.rotation.y = time * 0.012;
      dust.rotation.y = -time * 0.022;
      tunnel.group.rotation.z = Math.sin(time * 0.12) * 0.025;
      tunnel.group.scale.setScalar(cinematic && isMobile ? 0.86 : 1);
      tunnel.rings.forEach(function (item, index) {
        item.mesh.rotation.z = item.rotation + time * (index % 2 ? -0.055 : 0.075);
        item.material.opacity = entranceState.tunnelOpacity * item.baseOpacity;
      });
      tunnel.struts.material.opacity = entranceState.tunnelOpacity * 0.1;
      renderer.render(scene, camera);
    }

    var frame = 0;
    function fallbackFrame(now) {
      tick(now);
      if (!reduceMotion) frame = window.requestAnimationFrame(fallbackFrame);
    }
    if (!reduceMotion && window.gsap) window.gsap.ticker.add(tick);
    else if (!reduceMotion) frame = window.requestAnimationFrame(fallbackFrame);
    else tick(performance.now());

    renderer.domElement.addEventListener("pointerdown", function (event) {
      dragging = true;
      lastPointer = [event.clientX, event.clientY];
      renderer.domElement.setPointerCapture(event.pointerId);
    });
    renderer.domElement.addEventListener("pointermove", function (event) {
      var bounds = host.getBoundingClientRect();
      pointerTarget = [((event.clientX - bounds.left) / Math.max(1, bounds.width) - 0.5), ((event.clientY - bounds.top) / Math.max(1, bounds.height) - 0.5)];
      if (dragging) {
        dragRotation[0] += (event.clientX - lastPointer[0]) * 0.008;
        dragRotation[1] += (event.clientY - lastPointer[1]) * 0.006;
        lastPointer = [event.clientX, event.clientY];
      }
    }, { passive: true });
    function stopDrag() { dragging = false; pointerTarget = [0, 0]; }
    renderer.domElement.addEventListener("pointerup", stopDrag);
    renderer.domElement.addEventListener("pointercancel", stopDrag);
    renderer.domElement.addEventListener("pointerleave", function () { if (!dragging) pointerTarget = [0, 0]; });

    if (window.IntersectionObserver) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (visible && reduceMotion) tick(performance.now());
      }, { rootMargin: "120px" }).observe(host);
    }
    if (window.ResizeObserver) {
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(host);
    } else window.addEventListener("resize", resize, { passive: true });

    window.QSA3DArt = {
      group: art,
      camera: camera,
      setScrollProgress: function (progress) { scrollRotation = progress * 0.84; },
      startCinematic: startCinematic,
      endCinematic: endCinematic
    };

    function startCinematic() {
      if (reduceMotion) return;
      if (entrance) entrance.kill();
      cinematic = true;
      visible = true;
      introStarted = performance.now();
      time = 0;
      entranceState.progress = 0;
      entranceState.tunnelOpacity = 1;
      renderer.setClearColor(0x070d1b, 1);
      renderer.domElement.classList.add("qsa3d-cinematic-canvas");
      document.body.appendChild(renderer.domElement);
      resize();
      caption.textContent = "ZOOMING THROUGH SCALE";
      if (window.gsap) {
        entrance = window.gsap.timeline({ onComplete: function () { caption.textContent = "QUANTUM FIELD / READY"; } });
        entrance.to(entranceState, { progress: 0.56, duration: 1.42, ease: "power2.in" });
        entrance.to(entranceState, { progress: 1, duration: 1.72, ease: "power3.out" });
        entrance.to(entranceState, { tunnelOpacity: 0, duration: 1.36, ease: "power2.out" }, "-=0.9");
      }
    }

    function endCinematic() {
      if (!cinematic) return;
      if (entrance) entrance.kill();
      entrance = null;
      entranceState.progress = 1;
      entranceState.tunnelOpacity = 0;
      earthGroup.visible = false;
      art.visible = true;
      art.scale.setScalar(1);
      art.position.set(0, 0, 0);
      orbits.forEach(function (item) { item.group.visible = true; });
      renderer.domElement.classList.remove("qsa3d-cinematic-canvas");
      host.appendChild(renderer.domElement);
      renderer.setClearColor(0x070d1b, 0);
      cinematic = false;
      var bounds = host.getBoundingClientRect();
      visible = bounds.bottom > 0 && bounds.top < window.innerHeight;
      resize();
      caption.textContent = "ELECTRON PROBABILITY FIELD";
    }
  }

  function createElectronCloud(THREE, count) {
    var positions = new Float32Array(count * 3);
    var colors = new Float32Array(count * 3);
    function gaussian() {
      var u = Math.max(0.0001, Math.random());
      var v = Math.random();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    }
    for (var i = 0; i < count; i++) {
      var lobe = Math.random() < 0.5 ? -1 : 1;
      var shell = 0.48 + Math.random() * 0.72;
      positions[i * 3] = gaussian() * 0.36 * shell;
      positions[i * 3 + 1] = lobe * (0.56 + Math.abs(gaussian()) * 0.46) * shell;
      positions[i * 3 + 2] = gaussian() * 0.36 * shell;
      var mix = Math.random();
      colors[i * 3] = 0.34 + mix * 0.46;
      colors[i * 3 + 1] = 0.72 + (1 - mix) * 0.2;
      colors[i * 3 + 2] = 0.96;
    }
    var geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    var material = new THREE.PointsMaterial({
      size: 0.047,
      vertexColors: true,
      transparent: true,
      opacity: 0.44,
      sizeAttenuation: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    return new THREE.Points(geometry, material);
  }

  function createWarpTunnel(THREE) {
    var group = new THREE.Group();
    var colors = [0x6de8ff, 0x9484ff, 0x83f1db, 0x7ca8ff, 0x70e7f7];
    var rings = [];
    var positions = [17, 12.4, 7.8, 3.2, -1.4];
    var radii = [2.55, 2.2, 1.85, 1.5, 1.2];
    positions.forEach(function (z, index) {
      var material = new THREE.MeshBasicMaterial({
        color: colors[index], transparent: true, opacity: 0.31 - index * 0.025,
        blending: THREE.AdditiveBlending, depthWrite: false
      });
      var mesh = new THREE.Mesh(new THREE.TorusGeometry(radii[index], 0.022, 7, 112), material);
      mesh.position.z = z;
      mesh.rotation.set(index * 0.13, index * 0.19, index * 0.24);
      group.add(mesh);
      rings.push({ mesh: mesh, material: material, baseOpacity: material.opacity, rotation: index * 0.24 });
    });

    var strutPositions = [];
    for (var ray = 0; ray < 14; ray++) {
      var angle = (ray / 14) * Math.PI * 2;
      for (var segment = 0; segment < positions.length - 1; segment++) {
        var startRadius = radii[segment] * 0.985;
        var endRadius = radii[segment + 1] * 0.985;
        strutPositions.push(
          Math.cos(angle) * startRadius, Math.sin(angle) * startRadius, positions[segment],
          Math.cos(angle + 0.1) * endRadius, Math.sin(angle + 0.1) * endRadius, positions[segment + 1]
        );
      }
    }
    var strutGeometry = new THREE.BufferGeometry();
    strutGeometry.setAttribute("position", new THREE.Float32BufferAttribute(strutPositions, 3));
    var strutMaterial = new THREE.LineBasicMaterial({ color: 0x82caff, transparent: true, opacity: 0.1, depthWrite: false });
    var struts = new THREE.LineSegments(strutGeometry, strutMaterial);
    group.add(struts);
    return { group: group, rings: rings, struts: struts };
  }

  function makeStars(THREE, count, dust) {
    var positions = new Float32Array(count * 3);
    for (var i = 0; i < count; i++) {
      var radius = dust ? 3.2 + Math.random() * 4.2 : 3.8 + Math.random() * 8.8;
      var angle = Math.random() * Math.PI * 2;
      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = Math.sin(angle) * radius * 0.7;
      positions[i * 3 + 2] = dust ? -8 + Math.random() * 12 : -18 + Math.random() * 40;
    }
    var geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    var material = new THREE.PointsMaterial({
      color: dust ? 0x8a9aff : 0xb5c7ff,
      size: dust ? 0.055 : 0.033,
      transparent: true,
      opacity: dust ? 0.48 : 0.78,
      sizeAttenuation: true,
      depthWrite: false
    });
    return new THREE.Points(geometry, material);
  }

  function createCanvasFallback(host) {
    var canvas = document.createElement("canvas");
    var context = canvas.getContext("2d");
    if (!context) return;
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", "Animated quantum atom and star field (Canvas 2D fallback)");
    host.appendChild(canvas);
    host.classList.add("qsa3d-ready");
    var caption = addCaption(host);
    var stars = [];
    for (var i = 0; i < 140; i++) stars.push({ x: Math.random(), y: Math.random(), r: 0.35 + Math.random() * 1.15, phase: Math.random() * 5 });
    var angle = 0;
    var rotationX = -0.18;
    var drag = null;
    var cinematic = false;
    var frame = 0;
    var started = performance.now();
    function draw(now) {
      var width = Math.max(1, cinematic ? window.innerWidth : host.clientWidth);
      var height = Math.max(1, cinematic ? window.innerHeight : host.clientHeight);
      var dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.15 : 1.4);
      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.clearRect(0, 0, width, height);
      var intro = reduceMotion ? 1 : Math.min(1, (now - started) / 2650);
      var ease = intro < 0.62 ? 0.76 * Math.pow(intro / 0.62, 2.25) : 0.76 + 0.24 * (1 - Math.pow(1 - (intro - 0.62) / 0.38, 3.2));
      var cx = width * 0.5;
      var cy = height * 0.53;
      var size = Math.min(width, height) * (0.105 + ease * 0.225);
      if (caption) caption.textContent = reduceMotion ? "QUANTUM FIELD / READY" : intro < 0.68 ? "ENTERING THE QUANTUM FIELD" : intro < 1 ? "ORBITAL SYSTEM ONLINE" : "DRAG TO SHIFT ORBITALS";
      if (!reduceMotion && !drag) angle += 0.006;
      stars.forEach(function (star) {
        var alpha = 0.2 + (Math.sin(now * 0.001 + star.phase) + 1) * 0.27;
        context.fillStyle = "rgba(180,200,255," + alpha.toFixed(2) + ")";
        context.beginPath();
        context.arc(star.x * width, star.y * height, star.r, 0, Math.PI * 2);
        context.fill();
      });
      if (!reduceMotion && intro < 0.92) {
        var streakAlpha = Math.max(0, (0.92 - intro) / 0.92) * 0.28;
        for (var streak = 0; streak < 30; streak++) {
          var direction = (streak / 30) * Math.PI * 2 + now * 0.00008;
          var startRadius = size * (0.32 + (streak % 4) * 0.06);
          var endRadius = startRadius + Math.min(width, height) * (0.14 + (1 - intro) * 0.52);
          context.strokeStyle = "rgba(111,224,255," + streakAlpha.toFixed(3) + ")";
          context.lineWidth = streak % 6 === 0 ? 1.2 : 0.7;
          context.beginPath();
          context.moveTo(cx + Math.cos(direction) * startRadius, cy + Math.sin(direction) * startRadius);
          context.lineTo(cx + Math.cos(direction) * endRadius, cy + Math.sin(direction) * endRadius);
          context.stroke();
        }
      }
      context.save();
      context.translate(cx, cy);
      context.rotate(rotationX);
      for (var ring = 0; ring < 3; ring++) {
        context.save();
        context.rotate(angle * (ring % 2 ? -0.68 : 0.62) + ring * 1.05);
        context.scale(1, 0.42 + ring * 0.12);
        context.strokeStyle = ["rgba(105,220,255,.74)", "rgba(160,140,255,.66)", "rgba(122,238,216,.55)"][ring];
        context.lineWidth = 1.35;
        context.beginPath();
        context.ellipse(0, 0, size, size, 0, 0, Math.PI * 2);
        context.stroke();
        var ex = Math.cos(angle * (ring % 2 ? -0.9 : 1.1) + ring * 2.1) * size;
        var ey = Math.sin(angle * (ring % 2 ? -0.9 : 1.1) + ring * 2.1) * size * (0.42 + ring * 0.12);
        context.shadowBlur = 18;
        context.shadowColor = "#63e7ff";
        context.fillStyle = "#d4fbff";
        context.beginPath();
        context.arc(ex, ey, Math.max(3, size * 0.055), 0, Math.PI * 2);
        context.fill();
        context.restore();
      }
      var glow = context.createRadialGradient(0, 0, 0, 0, 0, size * 0.52);
      glow.addColorStop(0, "rgba(207,253,255,.95)");
      glow.addColorStop(0.35, "rgba(79,219,255,.86)");
      glow.addColorStop(1, "rgba(110,100,255,0)");
      context.fillStyle = glow;
      context.beginPath();
      context.arc(0, 0, size * 0.52, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
    canvas.addEventListener("pointerdown", function (event) { drag = [event.clientX, event.clientY]; canvas.setPointerCapture(event.pointerId); });
    canvas.addEventListener("pointermove", function (event) { if (!drag) return; angle += (event.clientX - drag[0]) * 0.009; rotationX += (event.clientY - drag[1]) * 0.004; drag = [event.clientX, event.clientY]; });
    function stop() { drag = null; }
    canvas.addEventListener("pointerup", stop);
    canvas.addEventListener("pointercancel", stop);
    draw(performance.now());
      if (!reduceMotion) frame = window.requestAnimationFrame(draw);
    if (window.ResizeObserver) new ResizeObserver(function () { draw(performance.now()); }).observe(host);
    window.QSA3DArt = {
      startCinematic: function () {
        if (reduceMotion) return;
        cinematic = true;
        started = performance.now();
        canvas.classList.add("qsa3d-cinematic-canvas");
        document.body.appendChild(canvas);
        draw(performance.now());
      },
      endCinematic: function () {
        if (!cinematic) return;
        cinematic = false;
        canvas.classList.remove("qsa3d-cinematic-canvas");
        host.appendChild(canvas);
        draw(performance.now());
      }
    };
  }
}());
