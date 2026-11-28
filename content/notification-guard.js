(() => {
  if (typeof window.Notification !== "function") {
    return;
  }
  const quietAttribute = "data-adaptiflow-quiet";
  const isQuiet = () => Boolean(document.documentElement?.hasAttribute(quietAttribute));
  const OriginalNotification = window.Notification;
  const originalRequestPermission = OriginalNotification.requestPermission.bind(OriginalNotification);

  OriginalNotification.requestPermission = function requestPermission(callback) {
    if (isQuiet()) {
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
      if (isQuiet()) {
        const silentNotification = new EventTarget();
        silentNotification.close = () => {};
        return silentNotification;
      }
      return Reflect.construct(target, argumentList, newTarget);
    }
  });
})();
