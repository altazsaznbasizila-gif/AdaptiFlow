(() => {
  const quietAttribute = "data-adaptiflow-quiet";
  const calmMediaAttribute = "data-adaptiflow-calm-media";
  const allowPlayAttribute = "data-adaptiflow-allow-play";
  const gestureWindow = 1500;
  const maximumPlayerDistance = 5;
  let lastGesture = { time: 0, target: null };

  function hasFlag(attributeName) {
    return Boolean(document.documentElement?.hasAttribute(attributeName));
  }

  function composedParent(node) {
    if (node.parentNode instanceof ShadowRoot) {
      return node.parentNode.host;
    }
    return node.parentNode;
  }

  function composedContains(container, node) {
    for (let current = node; current; current = composedParent(current)) {
      if (current === container) {
        return true;
      }
    }
    return false;
  }

  function isNearPlayer(media, target) {
    if (!target) {
      return false;
    }
    let ancestor = media;
    for (let distance = 0; ancestor && distance <= maximumPlayerDistance; distance += 1) {
      if (composedContains(ancestor, target)) {
        return ancestor !== document.body && ancestor !== document.documentElement;
      }
      ancestor = composedParent(ancestor);
    }
    return false;
  }

  function userStartedThis(media) {
    if (media.hasAttribute(allowPlayAttribute)) {
      return true;
    }
    return Date.now() - lastGesture.time < gestureWindow && isNearPlayer(media, lastGesture.target);
  }

  function rememberGesture(event) {
    if (!event.isTrusted) {
      return;
    }
    const target = event.type === "keydown" ? (document.activeElement ?? event.composedPath()[0]) : event.composedPath()[0];
    lastGesture = { time: Date.now(), target };
  }

  window.addEventListener("pointerdown", rememberGesture, true);
  window.addEventListener("keydown", rememberGesture, true);

  const originalPlay = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function play(...playArguments) {
    if (hasFlag(calmMediaAttribute) && this instanceof HTMLVideoElement && !userStartedThis(this)) {
      this.autoplay = false;
      return Promise.reject(new DOMException("Autoplay was stopped by AdaptiFlow.", "NotAllowedError"));
    }
    return originalPlay.apply(this, playArguments);
  };

  window.addEventListener("play", (event) => {
    const media = event.composedPath()[0];
    if (hasFlag(calmMediaAttribute) && media instanceof HTMLVideoElement && !userStartedThis(media)) {
      media.pause();
    }
  }, true);

  if (typeof window.Notification !== "function") {
    return;
  }
  const OriginalNotification = window.Notification;
  const originalRequestPermission = OriginalNotification.requestPermission.bind(OriginalNotification);

  OriginalNotification.requestPermission = function requestPermission(callback) {
    if (hasFlag(quietAttribute)) {
      const result = Promise.resolve("default");
      if (typeof callback === "function") {
        result.then(callback);
      }
      return result;
    }
    return originalRequestPermission(callback);
  };

  window.Notification = new Proxy(OriginalNotification, {
    construct(target, argumentList, newTarget) {
      if (hasFlag(quietAttribute)) {
        const silentNotification = new EventTarget();
        silentNotification.close = () => {};
        return silentNotification;
      }
      return Reflect.construct(target, argumentList, newTarget);
    }
  });
})();
