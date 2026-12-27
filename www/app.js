(() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __esm = (fn, res, err) => function __init() {
    if (err) throw err[0];
    try {
      return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
    } catch (e) {
      throw err = [e], e;
    }
  };
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };

  // node_modules/.pnpm/@capacitor+core@9.2.0/node_modules/@capacitor/core/dist/index.js
  var ExceptionCode, CapacitorException, getPlatformId, createCapacitor, initCapacitorGlobal, Capacitor, registerPlugin, WebPlugin, encode, decode, CapacitorCookiesPluginWeb, CapacitorCookies, readBlobAsBase64, normalizeHttpHeaders, buildUrlParams, buildRequestInit, CapacitorHttpPluginWeb, CapacitorHttp, SystemBarsStyle, SystemBarType, SystemBarsPluginWeb, SystemBars;
  var init_dist = __esm({
    "node_modules/.pnpm/@capacitor+core@9.2.0/node_modules/@capacitor/core/dist/index.js"() {
      (function(ExceptionCode2) {
        ExceptionCode2["Unimplemented"] = "UNIMPLEMENTED";
        ExceptionCode2["Unavailable"] = "UNAVAILABLE";
      })(ExceptionCode || (ExceptionCode = {}));
      CapacitorException = class extends Error {
        constructor(message, code, data) {
          super(message);
          this.message = message;
          this.code = code;
          this.data = data;
        }
      };
      getPlatformId = (win) => {
        var _a, _b;
        if (win === null || win === void 0 ? void 0 : win.androidBridge) {
          return "android";
        } else if ((_b = (_a = win === null || win === void 0 ? void 0 : win.webkit) === null || _a === void 0 ? void 0 : _a.messageHandlers) === null || _b === void 0 ? void 0 : _b.bridge) {
          return "ios";
        } else {
          return "web";
        }
      };
      createCapacitor = (win) => {
        const capCustomPlatform = win.CapacitorCustomPlatform || null;
        const cap = win.Capacitor || {};
        const Plugins = cap.Plugins = cap.Plugins || {};
        const getPlatform = () => {
          return capCustomPlatform !== null ? capCustomPlatform.name : getPlatformId(win);
        };
        const isNativePlatform = () => getPlatform() !== "web";
        const isPluginAvailable = (pluginName) => {
          const plugin = registeredPlugins.get(pluginName);
          if (plugin === null || plugin === void 0 ? void 0 : plugin.platforms.has(getPlatform())) {
            return true;
          }
          if (getPluginHeader(pluginName)) {
            return true;
          }
          return false;
        };
        const getPluginHeader = (pluginName) => {
          var _a;
          return (_a = cap.PluginHeaders) === null || _a === void 0 ? void 0 : _a.find((h) => h.name === pluginName);
        };
        const handleError = (err) => win.console.error(err);
        const registeredPlugins = /* @__PURE__ */ new Map();
        const registerPlugin2 = (pluginName, jsImplementations = {}) => {
          const registeredPlugin = registeredPlugins.get(pluginName);
          if (registeredPlugin) {
            console.warn(`Capacitor plugin "${pluginName}" already registered. Cannot register plugins twice.`);
            return registeredPlugin.proxy;
          }
          const platform = getPlatform();
          const pluginHeader = getPluginHeader(pluginName);
          let jsImplementation;
          const loadPluginImplementation = async () => {
            if (!jsImplementation && platform in jsImplementations) {
              jsImplementation = typeof jsImplementations[platform] === "function" ? jsImplementation = await jsImplementations[platform]() : jsImplementation = jsImplementations[platform];
            } else if (capCustomPlatform !== null && !jsImplementation && "web" in jsImplementations) {
              jsImplementation = typeof jsImplementations["web"] === "function" ? jsImplementation = await jsImplementations["web"]() : jsImplementation = jsImplementations["web"];
            }
            return jsImplementation;
          };
          const createPluginMethod = (impl, prop) => {
            var _a, _b;
            if (pluginHeader) {
              const methodHeader = pluginHeader === null || pluginHeader === void 0 ? void 0 : pluginHeader.methods.find((m) => prop === m.name);
              if (methodHeader) {
                if (methodHeader.rtype === "promise") {
                  return (options) => cap.nativePromise(pluginName, prop.toString(), options);
                } else {
                  return (options, callback) => cap.nativeCallback(pluginName, prop.toString(), options, callback);
                }
              } else if (impl) {
                return (_a = impl[prop]) === null || _a === void 0 ? void 0 : _a.bind(impl);
              }
            } else if (impl) {
              return (_b = impl[prop]) === null || _b === void 0 ? void 0 : _b.bind(impl);
            } else {
              throw new CapacitorException(`"${pluginName}" plugin is not implemented on ${platform}`, ExceptionCode.Unimplemented);
            }
          };
          const createPluginMethodWrapper = (prop) => {
            let remove;
            const wrapper = (...args) => {
              const p = loadPluginImplementation().then((impl) => {
                const fn = createPluginMethod(impl, prop);
                if (fn) {
                  const p2 = fn(...args);
                  remove = p2 === null || p2 === void 0 ? void 0 : p2.remove;
                  return p2;
                } else {
                  throw new CapacitorException(`"${pluginName}.${prop}()" is not implemented on ${platform}`, ExceptionCode.Unimplemented);
                }
              });
              if (prop === "addListener") {
                p.remove = async () => remove();
              }
              return p;
            };
            wrapper.toString = () => `${prop.toString()}() { [capacitor code] }`;
            Object.defineProperty(wrapper, "name", {
              value: prop,
              writable: false,
              configurable: false
            });
            return wrapper;
          };
          const addListener = createPluginMethodWrapper("addListener");
          const removeListener = createPluginMethodWrapper("removeListener");
          const addListenerNative = (eventName, callback) => {
            const call = addListener({ eventName }, callback).then((callbackId) => callbackId);
            const remove = async () => {
              const callbackId = await call;
              await removeListener({
                eventName,
                callbackId
              });
            };
            const p = new Promise((resolve2) => call.then(() => resolve2({ remove })));
            p.remove = async () => {
              console.warn(`Using addListener() without 'await' is deprecated.`);
              await remove();
            };
            return p;
          };
          const proxy = new Proxy({}, {
            get(_, prop) {
              switch (prop) {
                // https://github.com/facebook/react/issues/20030
                case "$$typeof":
                  return void 0;
                case "toJSON":
                  return () => ({});
                case "addListener":
                  return pluginHeader ? addListenerNative : addListener;
                case "removeListener":
                  return removeListener;
                default:
                  return createPluginMethodWrapper(prop);
              }
            }
          });
          Plugins[pluginName] = proxy;
          registeredPlugins.set(pluginName, {
            name: pluginName,
            proxy,
            platforms: /* @__PURE__ */ new Set([...Object.keys(jsImplementations), ...pluginHeader ? [platform] : []])
          });
          return proxy;
        };
        if (!cap.convertFileSrc) {
          cap.convertFileSrc = (filePath) => filePath;
        }
        cap.getPlatform = getPlatform;
        cap.handleError = handleError;
        cap.isNativePlatform = isNativePlatform;
        cap.isPluginAvailable = isPluginAvailable;
        cap.registerPlugin = registerPlugin2;
        cap.Exception = CapacitorException;
        cap.DEBUG = !!cap.DEBUG;
        cap.isLoggingEnabled = !!cap.isLoggingEnabled;
        return cap;
      };
      initCapacitorGlobal = (win) => win.Capacitor = createCapacitor(win);
      Capacitor = /* @__PURE__ */ initCapacitorGlobal(typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : {});
      registerPlugin = Capacitor.registerPlugin;
      WebPlugin = class {
        constructor() {
          this.listeners = {};
          this.retainedEventArguments = {};
          this.windowListeners = {};
        }
        addListener(eventName, listenerFunc) {
          let firstListener = false;
          const listeners = this.listeners[eventName];
          if (!listeners) {
            this.listeners[eventName] = [];
            firstListener = true;
          }
          this.listeners[eventName].push(listenerFunc);
          const windowListener = this.windowListeners[eventName];
          if (windowListener && !windowListener.registered) {
            this.addWindowListener(windowListener);
          }
          if (firstListener) {
            this.sendRetainedArgumentsForEvent(eventName);
          }
          const remove = async () => this.removeListener(eventName, listenerFunc);
          const p = Promise.resolve({ remove });
          return p;
        }
        async removeAllListeners() {
          this.listeners = {};
          for (const listener in this.windowListeners) {
            this.removeWindowListener(this.windowListeners[listener]);
          }
          this.windowListeners = {};
        }
        notifyListeners(eventName, data, retainUntilConsumed) {
          const listeners = this.listeners[eventName];
          if (!listeners) {
            if (retainUntilConsumed) {
              let args = this.retainedEventArguments[eventName];
              if (!args) {
                args = [];
              }
              args.push(data);
              this.retainedEventArguments[eventName] = args;
            }
            return;
          }
          listeners.forEach((listener) => listener(data));
        }
        hasListeners(eventName) {
          var _a;
          return !!((_a = this.listeners[eventName]) === null || _a === void 0 ? void 0 : _a.length);
        }
        registerWindowListener(windowEventName, pluginEventName) {
          this.windowListeners[pluginEventName] = {
            registered: false,
            windowEventName,
            pluginEventName,
            handler: (event) => {
              this.notifyListeners(pluginEventName, event);
            }
          };
        }
        unimplemented(msg = "not implemented") {
          return new Capacitor.Exception(msg, ExceptionCode.Unimplemented);
        }
        unavailable(msg = "not available") {
          return new Capacitor.Exception(msg, ExceptionCode.Unavailable);
        }
        async removeListener(eventName, listenerFunc) {
          const listeners = this.listeners[eventName];
          if (!listeners) {
            return;
          }
          const index = listeners.indexOf(listenerFunc);
          if (index !== -1) {
            this.listeners[eventName].splice(index, 1);
          }
          if (!this.listeners[eventName].length) {
            this.removeWindowListener(this.windowListeners[eventName]);
          }
        }
        addWindowListener(handle) {
          window.addEventListener(handle.windowEventName, handle.handler);
          handle.registered = true;
        }
        removeWindowListener(handle) {
          if (!handle) {
            return;
          }
          window.removeEventListener(handle.windowEventName, handle.handler);
          handle.registered = false;
        }
        sendRetainedArgumentsForEvent(eventName) {
          const args = this.retainedEventArguments[eventName];
          if (!args) {
            return;
          }
          delete this.retainedEventArguments[eventName];
          args.forEach((arg) => {
            this.notifyListeners(eventName, arg);
          });
        }
      };
      encode = (str) => encodeURIComponent(str).replace(/%(2[346B]|5E|60|7C)/g, decodeURIComponent).replace(/[()]/g, escape);
      decode = (str) => str.replace(/(%[\dA-F]{2})+/gi, decodeURIComponent);
      CapacitorCookiesPluginWeb = class extends WebPlugin {
        async getCookies() {
          const cookies = document.cookie;
          const cookieMap = {};
          cookies.split(";").forEach((cookie) => {
            if (cookie.length <= 0)
              return;
            let [key, value] = cookie.replace(/=/, "CAP_COOKIE").split("CAP_COOKIE");
            key = decode(key).trim();
            value = decode(value).trim();
            cookieMap[key] = value;
          });
          return cookieMap;
        }
        async setCookie(options) {
          try {
            const encodedKey = encode(options.key);
            const encodedValue = encode(options.value);
            const expires = options.expires ? `; expires=${options.expires.replace("expires=", "")}` : "";
            const path = (options.path || "/").replace("path=", "");
            const domain = options.url != null && options.url.length > 0 ? `domain=${options.url}` : "";
            document.cookie = `${encodedKey}=${encodedValue || ""}${expires}; path=${path}; ${domain};`;
          } catch (error) {
            return Promise.reject(error);
          }
        }
        async deleteCookie(options) {
          try {
            document.cookie = `${options.key}=; Max-Age=0`;
          } catch (error) {
            return Promise.reject(error);
          }
        }
        async clearCookies() {
          try {
            const cookies = document.cookie.split(";") || [];
            for (const cookie of cookies) {
              document.cookie = cookie.replace(/^ +/, "").replace(/=.*/, `=;expires=${(/* @__PURE__ */ new Date()).toUTCString()};path=/`);
            }
          } catch (error) {
            return Promise.reject(error);
          }
        }
        async clearAllCookies() {
          try {
            await this.clearCookies();
          } catch (error) {
            return Promise.reject(error);
          }
        }
      };
      CapacitorCookies = registerPlugin("CapacitorCookies", {
        web: () => new CapacitorCookiesPluginWeb()
      });
      readBlobAsBase64 = async (blob) => new Promise((resolve2, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const base64String = reader.result;
          resolve2(base64String.indexOf(",") >= 0 ? base64String.split(",")[1] : base64String);
        };
        reader.onerror = (error) => reject(error);
        reader.readAsDataURL(blob);
      });
      normalizeHttpHeaders = (headers = {}) => {
        const originalKeys = Object.keys(headers);
        const loweredKeys = Object.keys(headers).map((k) => k.toLocaleLowerCase());
        const normalized = loweredKeys.reduce((acc, key, index) => {
          acc[key] = headers[originalKeys[index]];
          return acc;
        }, {});
        return normalized;
      };
      buildUrlParams = (params, shouldEncode = true) => {
        if (!params)
          return null;
        const output = Object.entries(params).reduce((accumulator, entry) => {
          const [key, value] = entry;
          let encodedValue;
          let item;
          if (Array.isArray(value)) {
            item = "";
            value.forEach((str) => {
              encodedValue = shouldEncode ? encodeURIComponent(str) : str;
              item += `${key}=${encodedValue}&`;
            });
            item.slice(0, -1);
          } else {
            encodedValue = shouldEncode ? encodeURIComponent(value) : value;
            item = `${key}=${encodedValue}`;
          }
          return `${accumulator}&${item}`;
        }, "");
        return output.substr(1);
      };
      buildRequestInit = (options, extra = {}) => {
        const output = Object.assign({ method: options.method || "GET", headers: options.headers }, extra);
        const headers = normalizeHttpHeaders(options.headers);
        const type = headers["content-type"] || "";
        if (typeof options.data === "string") {
          output.body = options.data;
        } else if (type.includes("application/x-www-form-urlencoded")) {
          const params = new URLSearchParams();
          for (const [key, value] of Object.entries(options.data || {})) {
            params.set(key, value);
          }
          output.body = params.toString();
        } else if (type.includes("multipart/form-data") || options.data instanceof FormData) {
          const form = new FormData();
          if (options.data instanceof FormData) {
            options.data.forEach((value, key) => {
              form.append(key, value);
            });
          } else {
            for (const key of Object.keys(options.data)) {
              form.append(key, options.data[key]);
            }
          }
          output.body = form;
          const headers2 = new Headers(output.headers);
          headers2.delete("content-type");
          output.headers = headers2;
        } else if (type.includes("application/json") || typeof options.data === "object") {
          output.body = JSON.stringify(options.data);
        }
        return output;
      };
      CapacitorHttpPluginWeb = class extends WebPlugin {
        /**
         * Perform an Http request given a set of options
         * @param options Options to build the HTTP request
         */
        async request(options) {
          const requestInit = buildRequestInit(options, options.webFetchExtra);
          const urlParams = buildUrlParams(options.params, options.shouldEncodeUrlParams);
          const url = urlParams ? `${options.url}?${urlParams}` : options.url;
          const response = await fetch(url, requestInit);
          const contentType = response.headers.get("content-type") || "";
          let { responseType = "text" } = response.ok ? options : {};
          if (contentType.includes("application/json")) {
            responseType = "json";
          }
          let data;
          let blob;
          switch (responseType) {
            case "arraybuffer":
            case "blob":
              blob = await response.blob();
              data = await readBlobAsBase64(blob);
              break;
            case "json":
              data = await response.json();
              break;
            case "document":
            case "text":
            default:
              data = await response.text();
          }
          const headers = {};
          response.headers.forEach((value, key) => {
            headers[key] = value;
          });
          return {
            data,
            headers,
            status: response.status,
            url: response.url
          };
        }
        /**
         * Perform an Http GET request given a set of options
         * @param options Options to build the HTTP request
         */
        async get(options) {
          return this.request(Object.assign(Object.assign({}, options), { method: "GET" }));
        }
        /**
         * Perform an Http POST request given a set of options
         * @param options Options to build the HTTP request
         */
        async post(options) {
          return this.request(Object.assign(Object.assign({}, options), { method: "POST" }));
        }
        /**
         * Perform an Http PUT request given a set of options
         * @param options Options to build the HTTP request
         */
        async put(options) {
          return this.request(Object.assign(Object.assign({}, options), { method: "PUT" }));
        }
        /**
         * Perform an Http PATCH request given a set of options
         * @param options Options to build the HTTP request
         */
        async patch(options) {
          return this.request(Object.assign(Object.assign({}, options), { method: "PATCH" }));
        }
        /**
         * Perform an Http DELETE request given a set of options
         * @param options Options to build the HTTP request
         */
        async delete(options) {
          return this.request(Object.assign(Object.assign({}, options), { method: "DELETE" }));
        }
      };
      CapacitorHttp = registerPlugin("CapacitorHttp", {
        web: () => new CapacitorHttpPluginWeb()
      });
      (function(SystemBarsStyle2) {
        SystemBarsStyle2["Dark"] = "DARK";
        SystemBarsStyle2["Light"] = "LIGHT";
        SystemBarsStyle2["Default"] = "DEFAULT";
      })(SystemBarsStyle || (SystemBarsStyle = {}));
      (function(SystemBarType2) {
        SystemBarType2["StatusBar"] = "StatusBar";
        SystemBarType2["NavigationBar"] = "NavigationBar";
      })(SystemBarType || (SystemBarType = {}));
      SystemBarsPluginWeb = class extends WebPlugin {
        async setStyle() {
          this.unavailable("not available for web");
        }
        async getStyle() {
          throw this.unavailable("not available for web");
        }
        async setAnimation() {
          this.unavailable("not available for web");
        }
        async show() {
          this.unavailable("not available for web");
        }
        async hide() {
          this.unavailable("not available for web");
        }
      };
      SystemBars = registerPlugin("SystemBars", {
        web: () => new SystemBarsPluginWeb()
      });
    }
  });

  // node_modules/.pnpm/@capacitor+status-bar@9.0.2_@capacitor+core@9.2.0/node_modules/@capacitor/status-bar/dist/esm/definitions.js
  var Style, Animation, StatusBarAnimation, StatusBarStyle;
  var init_definitions = __esm({
    "node_modules/.pnpm/@capacitor+status-bar@9.0.2_@capacitor+core@9.2.0/node_modules/@capacitor/status-bar/dist/esm/definitions.js"() {
      (function(Style2) {
        Style2["Dark"] = "DARK";
        Style2["Light"] = "LIGHT";
        Style2["Default"] = "DEFAULT";
      })(Style || (Style = {}));
      (function(Animation2) {
        Animation2["None"] = "NONE";
        Animation2["Slide"] = "SLIDE";
        Animation2["Fade"] = "FADE";
      })(Animation || (Animation = {}));
      StatusBarAnimation = Animation;
      StatusBarStyle = Style;
    }
  });

  // node_modules/.pnpm/@capacitor+status-bar@9.0.2_@capacitor+core@9.2.0/node_modules/@capacitor/status-bar/dist/esm/index.js
  var esm_exports = {};
  __export(esm_exports, {
    Animation: () => Animation,
    StatusBar: () => StatusBar,
    StatusBarAnimation: () => StatusBarAnimation,
    StatusBarStyle: () => StatusBarStyle,
    Style: () => Style
  });
  var StatusBar;
  var init_esm = __esm({
    "node_modules/.pnpm/@capacitor+status-bar@9.0.2_@capacitor+core@9.2.0/node_modules/@capacitor/status-bar/dist/esm/index.js"() {
      init_dist();
      init_definitions();
      StatusBar = registerPlugin("StatusBar");
    }
  });

  // node_modules/.pnpm/@capacitor-community+text-t_7870f3724e2bc53ce401a623bd7a3883/node_modules/@capacitor-community/text-to-speech/dist/esm/definitions.js
  var QueueStrategy;
  var init_definitions2 = __esm({
    "node_modules/.pnpm/@capacitor-community+text-t_7870f3724e2bc53ce401a623bd7a3883/node_modules/@capacitor-community/text-to-speech/dist/esm/definitions.js"() {
      (function(QueueStrategy2) {
        QueueStrategy2[QueueStrategy2["Flush"] = 0] = "Flush";
        QueueStrategy2[QueueStrategy2["Add"] = 1] = "Add";
      })(QueueStrategy || (QueueStrategy = {}));
    }
  });

  // node_modules/.pnpm/@capacitor-community+text-t_7870f3724e2bc53ce401a623bd7a3883/node_modules/@capacitor-community/text-to-speech/dist/esm/web.js
  var web_exports = {};
  __export(web_exports, {
    TextToSpeechWeb: () => TextToSpeechWeb
  });
  var TextToSpeechWeb;
  var init_web = __esm({
    "node_modules/.pnpm/@capacitor-community+text-t_7870f3724e2bc53ce401a623bd7a3883/node_modules/@capacitor-community/text-to-speech/dist/esm/web.js"() {
      init_dist();
      TextToSpeechWeb = class extends WebPlugin {
        constructor() {
          super();
          this.speechSynthesis = null;
          if ("speechSynthesis" in window) {
            this.speechSynthesis = window.speechSynthesis;
            window.addEventListener("beforeunload", () => {
              this.stop();
            });
          }
        }
        async speak(options) {
          if (!this.speechSynthesis) {
            this.throwUnsupportedError();
          }
          await this.stop();
          const speechSynthesis = this.speechSynthesis;
          const utterance = this.createSpeechSynthesisUtterance(options);
          return new Promise((resolve2, reject) => {
            utterance.onend = () => {
              resolve2();
            };
            utterance.onerror = (event) => {
              reject(event);
            };
            speechSynthesis.speak(utterance);
          });
        }
        async stop() {
          if (!this.speechSynthesis) {
            this.throwUnsupportedError();
          }
          this.speechSynthesis.cancel();
        }
        async getSupportedLanguages() {
          const voices = this.getSpeechSynthesisVoices();
          const languages = voices.map((voice) => voice.lang);
          const filteredLanguages = languages.filter((v, i, a) => a.indexOf(v) == i);
          return { languages: filteredLanguages };
        }
        async getSupportedVoices() {
          const voices = this.getSpeechSynthesisVoices();
          return { voices };
        }
        async isLanguageSupported(options) {
          const result2 = await this.getSupportedLanguages();
          const isLanguageSupported = result2.languages.includes(options.lang);
          return { supported: isLanguageSupported };
        }
        async openInstall() {
          this.throwUnimplementedError();
        }
        createSpeechSynthesisUtterance(options) {
          const voices = this.getSpeechSynthesisVoices();
          const utterance = new SpeechSynthesisUtterance();
          const { text, lang, rate, pitch, volume, voice } = options;
          if (voice !== void 0) {
            utterance.voice = voices[voice];
          }
          if (volume !== void 0) {
            utterance.volume = volume >= 0 && volume <= 1 ? volume : 1;
          }
          if (rate !== void 0) {
            utterance.rate = rate >= 0.1 && rate <= 10 ? rate : 1;
          }
          if (pitch !== void 0) {
            utterance.pitch = pitch >= 0 && pitch <= 2 ? pitch : 2;
          }
          if (lang) {
            utterance.lang = lang;
          }
          utterance.text = text;
          return utterance;
        }
        getSpeechSynthesisVoices() {
          if (!this.speechSynthesis) {
            this.throwUnsupportedError();
          }
          if (!this.supportedVoices || this.supportedVoices.length < 1) {
            this.supportedVoices = this.speechSynthesis.getVoices();
          }
          return this.supportedVoices;
        }
        throwUnsupportedError() {
          throw this.unavailable("SpeechSynthesis API not available in this browser.");
        }
        throwUnimplementedError() {
          throw this.unimplemented("Not implemented on web.");
        }
      };
    }
  });

  // node_modules/.pnpm/@capacitor-community+text-t_7870f3724e2bc53ce401a623bd7a3883/node_modules/@capacitor-community/text-to-speech/dist/esm/index.js
  var esm_exports2 = {};
  __export(esm_exports2, {
    QueueStrategy: () => QueueStrategy,
    TextToSpeech: () => TextToSpeech
  });
  var TextToSpeech;
  var init_esm2 = __esm({
    "node_modules/.pnpm/@capacitor-community+text-t_7870f3724e2bc53ce401a623bd7a3883/node_modules/@capacitor-community/text-to-speech/dist/esm/index.js"() {
      init_dist();
      init_definitions2();
      TextToSpeech = registerPlugin("TextToSpeech", {
        web: () => Promise.resolve().then(() => (init_web(), web_exports)).then((m) => new m.TextToSpeechWeb())
      });
      if ("speechSynthesis" in window) {
        window.speechSynthesis;
      }
    }
  });

  // node_modules/.pnpm/@capacitor+local-notifications@9.0.0_@capacitor+core@9.2.0/node_modules/@capacitor/local-notifications/dist/esm/definitions.js
  var Weekday;
  var init_definitions3 = __esm({
    "node_modules/.pnpm/@capacitor+local-notifications@9.0.0_@capacitor+core@9.2.0/node_modules/@capacitor/local-notifications/dist/esm/definitions.js"() {
      (function(Weekday2) {
        Weekday2[Weekday2["Sunday"] = 1] = "Sunday";
        Weekday2[Weekday2["Monday"] = 2] = "Monday";
        Weekday2[Weekday2["Tuesday"] = 3] = "Tuesday";
        Weekday2[Weekday2["Wednesday"] = 4] = "Wednesday";
        Weekday2[Weekday2["Thursday"] = 5] = "Thursday";
        Weekday2[Weekday2["Friday"] = 6] = "Friday";
        Weekday2[Weekday2["Saturday"] = 7] = "Saturday";
      })(Weekday || (Weekday = {}));
    }
  });

  // node_modules/.pnpm/@capacitor+local-notifications@9.0.0_@capacitor+core@9.2.0/node_modules/@capacitor/local-notifications/dist/esm/web.js
  var web_exports2 = {};
  __export(web_exports2, {
    LocalNotificationsWeb: () => LocalNotificationsWeb
  });
  var LocalNotificationsWeb;
  var init_web2 = __esm({
    "node_modules/.pnpm/@capacitor+local-notifications@9.0.0_@capacitor+core@9.2.0/node_modules/@capacitor/local-notifications/dist/esm/web.js"() {
      init_dist();
      LocalNotificationsWeb = class extends WebPlugin {
        constructor() {
          super(...arguments);
          this.pending = [];
          this.deliveredNotifications = [];
          this.hasNotificationSupport = () => {
            if (!("Notification" in window) || !Notification.requestPermission) {
              return false;
            }
            if (Notification.permission !== "granted") {
              try {
                new Notification("");
              } catch (e) {
                if (e instanceof Error && e.name === "TypeError") {
                  return false;
                }
              }
            }
            return true;
          };
        }
        async getDeliveredNotifications() {
          const deliveredSchemas = [];
          for (const notification of this.deliveredNotifications) {
            const deliveredSchema = {
              title: notification.title,
              id: parseInt(notification.tag),
              body: notification.body
            };
            deliveredSchemas.push(deliveredSchema);
          }
          return {
            notifications: deliveredSchemas
          };
        }
        async removeDeliveredNotifications(delivered) {
          for (const toRemove of delivered.notifications) {
            const found = this.deliveredNotifications.find((n) => n.tag === String(toRemove.id));
            found === null || found === void 0 ? void 0 : found.close();
            this.deliveredNotifications = this.deliveredNotifications.filter(() => !found);
          }
        }
        async removeDeliveredNotificationsById(options) {
          for (const id of options.ids) {
            const found = this.deliveredNotifications.find((n) => n.tag === String(id));
            found === null || found === void 0 ? void 0 : found.close();
            this.deliveredNotifications = this.deliveredNotifications.filter((n) => n !== found);
          }
        }
        async removeAllDeliveredNotifications() {
          for (const notification of this.deliveredNotifications) {
            notification.close();
          }
          this.deliveredNotifications = [];
        }
        async getByIds(options) {
          const ids = options.ids.map((id) => String(id));
          const scheduled = this.pending.filter((n) => ids.includes(String(n.id)));
          const delivered = this.deliveredNotifications.filter((n) => ids.includes(n.tag)).map((n) => this.deliveredToSchema(n));
          return { notifications: [...scheduled, ...delivered] };
        }
        async getAll(options) {
          const scheduled = [...this.pending];
          const delivered = this.deliveredNotifications.map((n) => this.deliveredToSchema(n));
          if ((options === null || options === void 0 ? void 0 : options.state) === "SCHEDULED") {
            return { notifications: scheduled };
          }
          if ((options === null || options === void 0 ? void 0 : options.state) === "TRIGGERED") {
            return { notifications: delivered };
          }
          return { notifications: [...scheduled, ...delivered] };
        }
        deliveredToSchema(notification) {
          return {
            title: notification.title,
            id: parseInt(notification.tag),
            body: notification.body
          };
        }
        async createChannel() {
          throw this.unimplemented("Not implemented on web.");
        }
        async deleteChannel() {
          throw this.unimplemented("Not implemented on web.");
        }
        async listChannels() {
          throw this.unimplemented("Not implemented on web.");
        }
        async schedule(options) {
          if (!this.hasNotificationSupport()) {
            throw this.unavailable("Notifications not supported in this browser.");
          }
          for (const notification of options.notifications) {
            this.sendNotification(notification);
          }
          return {
            notifications: options.notifications.map((notification) => ({
              id: notification.id
            }))
          };
        }
        async update(options) {
          if (!this.hasNotificationSupport()) {
            throw this.unavailable("Notifications not supported in this browser.");
          }
          const updated = [];
          for (const notification of options.notifications) {
            const index = this.pending.findIndex((n) => n.id === notification.id);
            if (index === -1) {
              continue;
            }
            this.pending.splice(index, 1);
            this.sendNotification(notification);
            updated.push(notification);
          }
          return {
            notifications: updated.map((notification) => ({ id: notification.id }))
          };
        }
        async getPending() {
          return {
            notifications: this.pending
          };
        }
        async cancelAll() {
          this.pending = [];
        }
        async registerActionTypes() {
          throw this.unimplemented("Not implemented on web.");
        }
        async cancel(pending) {
          this.pending = this.pending.filter((notification) => !pending.notifications.find((n) => n.id === notification.id));
        }
        async areEnabled() {
          const { display } = await this.checkPermissions();
          return {
            value: display === "granted"
          };
        }
        async changeExactNotificationSetting() {
          throw this.unimplemented("Not implemented on web.");
        }
        async checkExactNotificationSetting() {
          throw this.unimplemented("Not implemented on web.");
        }
        async requestPermissions() {
          if (!this.hasNotificationSupport()) {
            throw this.unavailable("Notifications not supported in this browser.");
          }
          const display = this.transformNotificationPermission(await Notification.requestPermission());
          return { display };
        }
        async checkPermissions() {
          if (!this.hasNotificationSupport()) {
            throw this.unavailable("Notifications not supported in this browser.");
          }
          const display = this.transformNotificationPermission(Notification.permission);
          return { display };
        }
        transformNotificationPermission(permission) {
          switch (permission) {
            case "granted":
              return "granted";
            case "denied":
              return "denied";
            default:
              return "prompt";
          }
        }
        sendPending() {
          var _a;
          const toRemove = [];
          const now = (/* @__PURE__ */ new Date()).getTime();
          for (const notification of this.pending) {
            if (((_a = notification.schedule) === null || _a === void 0 ? void 0 : _a.at) && notification.schedule.at.getTime() <= now) {
              this.buildNotification(notification);
              toRemove.push(notification);
            }
          }
          this.pending = this.pending.filter((notification) => !toRemove.find((n) => n === notification));
        }
        sendNotification(notification) {
          var _a;
          if ((_a = notification.schedule) === null || _a === void 0 ? void 0 : _a.at) {
            const diff = notification.schedule.at.getTime() - (/* @__PURE__ */ new Date()).getTime();
            this.pending.push(notification);
            setTimeout(() => {
              this.sendPending();
            }, diff);
            return;
          }
          this.buildNotification(notification);
        }
        buildNotification(notification) {
          const localNotification = new Notification(notification.title, {
            body: notification.body,
            tag: String(notification.id)
          });
          localNotification.addEventListener("click", this.onClick.bind(this, notification), false);
          localNotification.addEventListener("show", this.onShow.bind(this, notification), false);
          localNotification.addEventListener("close", () => {
            this.deliveredNotifications = this.deliveredNotifications.filter(() => !this);
          }, false);
          this.deliveredNotifications.push(localNotification);
          return localNotification;
        }
        onClick(notification) {
          const data = {
            actionId: "tap",
            notification
          };
          this.notifyListeners("localNotificationActionPerformed", data);
        }
        onShow(notification) {
          this.notifyListeners("localNotificationReceived", notification);
        }
      };
    }
  });

  // node_modules/.pnpm/@capacitor+local-notifications@9.0.0_@capacitor+core@9.2.0/node_modules/@capacitor/local-notifications/dist/esm/index.js
  var esm_exports3 = {};
  __export(esm_exports3, {
    LocalNotifications: () => LocalNotifications,
    Weekday: () => Weekday
  });
  var LocalNotifications;
  var init_esm3 = __esm({
    "node_modules/.pnpm/@capacitor+local-notifications@9.0.0_@capacitor+core@9.2.0/node_modules/@capacitor/local-notifications/dist/esm/index.js"() {
      init_dist();
      init_definitions3();
      LocalNotifications = registerPlugin("LocalNotifications", {
        web: () => Promise.resolve().then(() => (init_web2(), web_exports2)).then((m) => new m.LocalNotificationsWeb())
      });
    }
  });

  // node_modules/.pnpm/@capacitor+synapse@1.0.4/node_modules/@capacitor/synapse/dist/synapse.mjs
  function s(t) {
    t.CapacitorUtils.Synapse = new Proxy(
      {},
      {
        get(e, n) {
          return new Proxy({}, {
            get(w, o) {
              return (c, p, r) => {
                const i = t.Capacitor.Plugins[n];
                if (i === void 0) {
                  r(new Error(`Capacitor plugin ${n} not found`));
                  return;
                }
                if (typeof i[o] != "function") {
                  r(new Error(`Method ${o} not found in Capacitor plugin ${n}`));
                  return;
                }
                (async () => {
                  try {
                    const a = await i[o](c);
                    p(a);
                  } catch (a) {
                    r(a);
                  }
                })();
              };
            }
          });
        }
      }
    );
  }
  function u(t) {
    t.CapacitorUtils.Synapse = new Proxy(
      {},
      {
        get(e, n) {
          return t.cordova.plugins[n];
        }
      }
    );
  }
  function f(t = false) {
    typeof window > "u" || (window.CapacitorUtils = window.CapacitorUtils || {}, window.Capacitor !== void 0 && !t ? s(window) : window.cordova !== void 0 && u(window));
  }
  var init_synapse = __esm({
    "node_modules/.pnpm/@capacitor+synapse@1.0.4/node_modules/@capacitor/synapse/dist/synapse.mjs"() {
    }
  });

  // node_modules/.pnpm/@capacitor+filesystem@9.0.0_@capacitor+core@9.2.0/node_modules/@capacitor/filesystem/dist/esm/definitions.js
  var Directory, Encoding, FilesystemDirectory, FilesystemEncoding;
  var init_definitions4 = __esm({
    "node_modules/.pnpm/@capacitor+filesystem@9.0.0_@capacitor+core@9.2.0/node_modules/@capacitor/filesystem/dist/esm/definitions.js"() {
      (function(Directory2) {
        Directory2["Documents"] = "DOCUMENTS";
        Directory2["Data"] = "DATA";
        Directory2["Library"] = "LIBRARY";
        Directory2["Cache"] = "CACHE";
        Directory2["External"] = "EXTERNAL";
        Directory2["ExternalStorage"] = "EXTERNAL_STORAGE";
        Directory2["ExternalCache"] = "EXTERNAL_CACHE";
        Directory2["LibraryNoCloud"] = "LIBRARY_NO_CLOUD";
        Directory2["Temporary"] = "TEMPORARY";
      })(Directory || (Directory = {}));
      (function(Encoding2) {
        Encoding2["UTF8"] = "utf8";
        Encoding2["ASCII"] = "ascii";
        Encoding2["UTF16"] = "utf16";
      })(Encoding || (Encoding = {}));
      FilesystemDirectory = Directory;
      FilesystemEncoding = Encoding;
    }
  });

  // node_modules/.pnpm/@capacitor+filesystem@9.0.0_@capacitor+core@9.2.0/node_modules/@capacitor/filesystem/dist/esm/web.js
  var web_exports3 = {};
  __export(web_exports3, {
    FilesystemWeb: () => FilesystemWeb
  });
  function resolve(path) {
    const posix = path.split("/").filter((item) => item !== ".");
    const newPosix = [];
    posix.forEach((item) => {
      if (item === ".." && newPosix.length > 0 && newPosix[newPosix.length - 1] !== "..") {
        newPosix.pop();
      } else {
        newPosix.push(item);
      }
    });
    return newPosix.join("/");
  }
  function isPathParent(parent, children) {
    parent = resolve(parent);
    children = resolve(children);
    const pathsA = parent.split("/");
    const pathsB = children.split("/");
    return parent !== children && pathsA.every((value, index) => value === pathsB[index]);
  }
  var FilesystemWeb;
  var init_web3 = __esm({
    "node_modules/.pnpm/@capacitor+filesystem@9.0.0_@capacitor+core@9.2.0/node_modules/@capacitor/filesystem/dist/esm/web.js"() {
      init_dist();
      init_definitions4();
      FilesystemWeb = class _FilesystemWeb extends WebPlugin {
        constructor() {
          super(...arguments);
          this.DB_VERSION = 1;
          this.DB_NAME = "Disc";
          this._writeCmds = ["add", "put", "delete"];
          this.downloadFile = async (options) => {
            var _a, _b;
            const requestInit = buildRequestInit(options, options.webFetchExtra);
            const response = await fetch(options.url, requestInit);
            let blob;
            if (!options.progress)
              blob = await response.blob();
            else if (!(response === null || response === void 0 ? void 0 : response.body))
              blob = new Blob();
            else {
              const reader = response.body.getReader();
              let bytes = 0;
              const chunks = [];
              const contentType = response.headers.get("content-type");
              const contentLength = parseInt(response.headers.get("content-length") || "0", 10);
              while (true) {
                const { done, value } = await reader.read();
                if (done)
                  break;
                chunks.push(value);
                bytes += (value === null || value === void 0 ? void 0 : value.length) || 0;
                const status = {
                  url: options.url,
                  bytes,
                  contentLength
                };
                this.notifyListeners("progress", status);
              }
              const allChunks = new Uint8Array(bytes);
              let position = 0;
              for (const chunk of chunks) {
                if (typeof chunk === "undefined")
                  continue;
                allChunks.set(chunk, position);
                position += chunk.length;
              }
              blob = new Blob([allChunks.buffer], { type: contentType || void 0 });
            }
            const result2 = await this.writeFile({
              path: options.path,
              directory: (_a = options.directory) !== null && _a !== void 0 ? _a : void 0,
              recursive: (_b = options.recursive) !== null && _b !== void 0 ? _b : false,
              data: blob
            });
            return { path: result2.uri, blob };
          };
        }
        readFileInChunks(_options, _callback) {
          throw this.unavailable("Method not implemented.");
        }
        async initDb() {
          if (this._db !== void 0) {
            return this._db;
          }
          if (!("indexedDB" in window)) {
            throw this.unavailable("This browser doesn't support IndexedDB");
          }
          return new Promise((resolve2, reject) => {
            const request = indexedDB.open(this.DB_NAME, this.DB_VERSION);
            request.onupgradeneeded = _FilesystemWeb.doUpgrade;
            request.onsuccess = () => {
              this._db = request.result;
              resolve2(request.result);
            };
            request.onerror = () => reject(request.error);
            request.onblocked = () => {
              console.warn("db blocked");
            };
          });
        }
        static doUpgrade(event) {
          const eventTarget = event.target;
          const db = eventTarget.result;
          switch (event.oldVersion) {
            case 0:
            case 1:
            default: {
              if (db.objectStoreNames.contains("FileStorage")) {
                db.deleteObjectStore("FileStorage");
              }
              const store = db.createObjectStore("FileStorage", { keyPath: "path" });
              store.createIndex("by_folder", "folder");
            }
          }
        }
        async dbRequest(cmd, args) {
          const readFlag = this._writeCmds.indexOf(cmd) !== -1 ? "readwrite" : "readonly";
          return this.initDb().then((conn) => {
            return new Promise((resolve2, reject) => {
              const tx = conn.transaction(["FileStorage"], readFlag);
              const store = tx.objectStore("FileStorage");
              const req = store[cmd](...args);
              req.onsuccess = () => resolve2(req.result);
              req.onerror = () => reject(req.error);
            });
          });
        }
        async dbIndexRequest(indexName, cmd, args) {
          const readFlag = this._writeCmds.indexOf(cmd) !== -1 ? "readwrite" : "readonly";
          return this.initDb().then((conn) => {
            return new Promise((resolve2, reject) => {
              const tx = conn.transaction(["FileStorage"], readFlag);
              const store = tx.objectStore("FileStorage");
              const index = store.index(indexName);
              const req = index[cmd](...args);
              req.onsuccess = () => resolve2(req.result);
              req.onerror = () => reject(req.error);
            });
          });
        }
        getPath(directory, uriPath) {
          const cleanedUriPath = uriPath !== void 0 ? uriPath.replace(/^[/]+|[/]+$/g, "") : "";
          let fsPath = "";
          if (directory !== void 0)
            fsPath += "/" + directory;
          if (uriPath !== "")
            fsPath += "/" + cleanedUriPath;
          return fsPath;
        }
        async clear() {
          const conn = await this.initDb();
          const tx = conn.transaction(["FileStorage"], "readwrite");
          const store = tx.objectStore("FileStorage");
          store.clear();
        }
        /**
         * Read a file from disk
         * @param options options for the file read
         * @return a promise that resolves with the read file data result
         */
        async readFile(options) {
          const path = this.getPath(options.directory, options.path);
          const entry = await this.dbRequest("get", [path]);
          if (entry === void 0)
            throw Error("File does not exist.");
          return { data: entry.content ? entry.content : "" };
        }
        /**
         * Write a file to disk in the specified location on device
         * @param options options for the file write
         * @return a promise that resolves with the file write result
         */
        async writeFile(options) {
          const path = this.getPath(options.directory, options.path);
          let data = options.data;
          const encoding = options.encoding;
          const doRecursive = options.recursive;
          const occupiedEntry = await this.dbRequest("get", [path]);
          if (occupiedEntry && occupiedEntry.type === "directory")
            throw Error("The supplied path is a directory.");
          const parentPath = path.substr(0, path.lastIndexOf("/"));
          const parentEntry = await this.dbRequest("get", [parentPath]);
          if (parentEntry === void 0) {
            const subDirIndex = parentPath.indexOf("/", 1);
            if (subDirIndex !== -1) {
              const parentArgPath = parentPath.substr(subDirIndex);
              await this.mkdir({
                path: parentArgPath,
                directory: options.directory,
                recursive: doRecursive
              });
            }
          }
          if (!encoding && !(data instanceof Blob)) {
            data = data.indexOf(",") >= 0 ? data.split(",")[1] : data;
            if (!this.isBase64String(data))
              throw Error("The supplied data is not valid base64 content.");
          }
          const now = Date.now();
          const pathObj = {
            path,
            folder: parentPath,
            type: "file",
            size: data instanceof Blob ? data.size : data.length,
            ctime: now,
            mtime: now,
            content: data
          };
          await this.dbRequest("put", [pathObj]);
          return {
            uri: pathObj.path
          };
        }
        /**
         * Append to a file on disk in the specified location on device
         * @param options options for the file append
         * @return a promise that resolves with the file write result
         */
        async appendFile(options) {
          const path = this.getPath(options.directory, options.path);
          let data = options.data;
          const encoding = options.encoding;
          const parentPath = path.substr(0, path.lastIndexOf("/"));
          const now = Date.now();
          let ctime = now;
          const occupiedEntry = await this.dbRequest("get", [path]);
          if (occupiedEntry && occupiedEntry.type === "directory")
            throw Error("The supplied path is a directory.");
          const parentEntry = await this.dbRequest("get", [parentPath]);
          if (parentEntry === void 0) {
            const subDirIndex = parentPath.indexOf("/", 1);
            if (subDirIndex !== -1) {
              const parentArgPath = parentPath.substr(subDirIndex);
              await this.mkdir({
                path: parentArgPath,
                directory: options.directory,
                recursive: true
              });
            }
          }
          if (!encoding && !this.isBase64String(data))
            throw Error("The supplied data is not valid base64 content.");
          if (occupiedEntry !== void 0) {
            if (occupiedEntry.content instanceof Blob) {
              throw Error("The occupied entry contains a Blob object which cannot be appended to.");
            }
            if (occupiedEntry.content !== void 0 && !encoding) {
              data = btoa(atob(occupiedEntry.content) + atob(data));
            } else {
              data = occupiedEntry.content + data;
            }
            ctime = occupiedEntry.ctime;
          }
          const pathObj = {
            path,
            folder: parentPath,
            type: "file",
            size: data.length,
            ctime,
            mtime: now,
            content: data
          };
          await this.dbRequest("put", [pathObj]);
        }
        /**
         * Delete a file from disk
         * @param options options for the file delete
         * @return a promise that resolves with the deleted file data result
         */
        async deleteFile(options) {
          const path = this.getPath(options.directory, options.path);
          const entry = await this.dbRequest("get", [path]);
          if (entry === void 0)
            throw Error("File does not exist.");
          const entries = await this.dbIndexRequest("by_folder", "getAllKeys", [IDBKeyRange.only(path)]);
          if (entries.length !== 0)
            throw Error("Folder is not empty.");
          await this.dbRequest("delete", [path]);
        }
        /**
         * Create a directory.
         * @param options options for the mkdir
         * @return a promise that resolves with the mkdir result
         */
        async mkdir(options) {
          const path = this.getPath(options.directory, options.path);
          const doRecursive = options.recursive;
          const parentPath = path.substr(0, path.lastIndexOf("/"));
          const depth = (path.match(/\//g) || []).length;
          const parentEntry = await this.dbRequest("get", [parentPath]);
          const occupiedEntry = await this.dbRequest("get", [path]);
          if (depth === 1)
            throw Error("Cannot create Root directory");
          if (occupiedEntry !== void 0)
            throw Error("Current directory does already exist.");
          if (!doRecursive && depth !== 2 && parentEntry === void 0)
            throw Error("Parent directory must exist");
          if (doRecursive && depth !== 2 && parentEntry === void 0) {
            const parentArgPath = parentPath.substr(parentPath.indexOf("/", 1));
            await this.mkdir({
              path: parentArgPath,
              directory: options.directory,
              recursive: doRecursive
            });
          }
          const now = Date.now();
          const pathObj = {
            path,
            folder: parentPath,
            type: "directory",
            size: 0,
            ctime: now,
            mtime: now
          };
          await this.dbRequest("put", [pathObj]);
        }
        /**
         * Remove a directory
         * @param options the options for the directory remove
         */
        async rmdir(options) {
          const { path, directory, recursive } = options;
          const fullPath = this.getPath(directory, path);
          const entry = await this.dbRequest("get", [fullPath]);
          if (entry === void 0)
            throw Error("Folder does not exist.");
          if (entry.type !== "directory")
            throw Error("Requested path is not a directory");
          const readDirResult = await this.readdir({ path, directory });
          if (readDirResult.files.length !== 0 && !recursive)
            throw Error("Folder is not empty");
          for (const entry2 of readDirResult.files) {
            const entryPath = `${path}/${entry2.name}`;
            const entryObj = await this.stat({ path: entryPath, directory });
            if (entryObj.type === "file") {
              await this.deleteFile({ path: entryPath, directory });
            } else {
              await this.rmdir({ path: entryPath, directory, recursive });
            }
          }
          await this.dbRequest("delete", [fullPath]);
        }
        /**
         * Return a list of files from the directory (not recursive)
         * @param options the options for the readdir operation
         * @return a promise that resolves with the readdir directory listing result
         */
        async readdir(options) {
          const path = this.getPath(options.directory, options.path);
          const entry = await this.dbRequest("get", [path]);
          if (options.path !== "" && entry === void 0)
            throw Error("Folder does not exist.");
          const entries = await this.dbIndexRequest("by_folder", "getAllKeys", [IDBKeyRange.only(path)]);
          const files = await Promise.all(entries.map(async (e) => {
            let subEntry = await this.dbRequest("get", [e]);
            if (subEntry === void 0) {
              subEntry = await this.dbRequest("get", [e + "/"]);
            }
            return {
              name: e.substring(path.length + 1),
              type: subEntry.type,
              size: subEntry.size,
              ctime: subEntry.ctime,
              mtime: subEntry.mtime,
              uri: subEntry.path
            };
          }));
          return { files };
        }
        /**
         * Return full File URI for a path and directory
         * @param options the options for the stat operation
         * @return a promise that resolves with the file stat result
         */
        async getUri(options) {
          const path = this.getPath(options.directory, options.path);
          let entry = await this.dbRequest("get", [path]);
          if (entry === void 0) {
            entry = await this.dbRequest("get", [path + "/"]);
          }
          return {
            uri: (entry === null || entry === void 0 ? void 0 : entry.path) || path
          };
        }
        /**
         * Return data about a file
         * @param options the options for the stat operation
         * @return a promise that resolves with the file stat result
         */
        async stat(options) {
          const path = this.getPath(options.directory, options.path);
          let entry = await this.dbRequest("get", [path]);
          if (entry === void 0) {
            entry = await this.dbRequest("get", [path + "/"]);
          }
          if (entry === void 0)
            throw Error("Entry does not exist.");
          return {
            name: entry.path.substring(path.length + 1),
            type: entry.type,
            size: entry.size,
            ctime: entry.ctime,
            mtime: entry.mtime,
            uri: entry.path
          };
        }
        /**
         * Rename a file or directory
         * @param options the options for the rename operation
         * @return a promise that resolves with the rename result
         */
        async rename(options) {
          await this._copy(options, true);
          return;
        }
        /**
         * Copy a file or directory
         * @param options the options for the copy operation
         * @return a promise that resolves with the copy result
         */
        async copy(options) {
          return this._copy(options, false);
        }
        async requestPermissions() {
          return { publicStorage: "granted" };
        }
        async checkPermissions() {
          return { publicStorage: "granted" };
        }
        /**
         * Function that can perform a copy or a rename
         * @param options the options for the rename operation
         * @param doRename whether to perform a rename or copy operation
         * @return a promise that resolves with the result
         */
        async _copy(options, doRename = false) {
          let { toDirectory } = options;
          const { to, from, directory: fromDirectory } = options;
          if (!to || !from) {
            throw Error("Both to and from must be provided");
          }
          if (!toDirectory) {
            toDirectory = fromDirectory;
          }
          const fromPath = this.getPath(fromDirectory, from);
          const toPath = this.getPath(toDirectory, to);
          if (fromPath === toPath) {
            return {
              uri: toPath
            };
          }
          if (isPathParent(fromPath, toPath)) {
            throw Error("To path cannot contain the from path");
          }
          let toObj;
          try {
            toObj = await this.stat({
              path: to,
              directory: toDirectory
            });
          } catch (_a) {
            const toPathComponents = to.split("/");
            toPathComponents.pop();
            const toPath2 = toPathComponents.join("/");
            if (toPathComponents.length > 0) {
              const toParentDirectory = await this.stat({
                path: toPath2,
                directory: toDirectory
              });
              if (toParentDirectory.type !== "directory") {
                throw new Error("Parent directory of the to path is a file");
              }
            }
          }
          if (toObj && toObj.type === "directory") {
            throw new Error("Cannot overwrite a directory with a file");
          }
          const fromObj = await this.stat({
            path: from,
            directory: fromDirectory
          });
          const updateTime = async (path, ctime2, mtime) => {
            const fullPath = this.getPath(toDirectory, path);
            const entry = await this.dbRequest("get", [fullPath]);
            entry.ctime = ctime2;
            entry.mtime = mtime;
            await this.dbRequest("put", [entry]);
          };
          const ctime = fromObj.ctime ? fromObj.ctime : Date.now();
          switch (fromObj.type) {
            // The "from" object is a file
            case "file": {
              const file = await this.readFile({
                path: from,
                directory: fromDirectory
              });
              if (doRename) {
                await this.deleteFile({
                  path: from,
                  directory: fromDirectory
                });
              }
              let encoding;
              if (!(file.data instanceof Blob) && !this.isBase64String(file.data)) {
                encoding = Encoding.UTF8;
              }
              const writeResult = await this.writeFile({
                path: to,
                directory: toDirectory,
                data: file.data,
                encoding
              });
              if (doRename) {
                await updateTime(to, ctime, fromObj.mtime);
              }
              return writeResult;
            }
            case "directory": {
              if (toObj) {
                throw Error("Cannot move a directory over an existing object");
              }
              try {
                await this.mkdir({
                  path: to,
                  directory: toDirectory,
                  recursive: false
                });
                if (doRename) {
                  await updateTime(to, ctime, fromObj.mtime);
                }
              } catch (_b) {
              }
              const contents = (await this.readdir({
                path: from,
                directory: fromDirectory
              })).files;
              for (const filename of contents) {
                await this._copy({
                  from: `${from}/${filename.name}`,
                  to: `${to}/${filename.name}`,
                  directory: fromDirectory,
                  toDirectory
                }, doRename);
              }
              if (doRename) {
                await this.rmdir({
                  path: from,
                  directory: fromDirectory
                });
              }
            }
          }
          return {
            uri: toPath
          };
        }
        isBase64String(str) {
          try {
            return btoa(atob(str)) == str;
          } catch (_a) {
            return false;
          }
        }
      };
      FilesystemWeb._debug = true;
    }
  });

  // node_modules/.pnpm/@capacitor+filesystem@9.0.0_@capacitor+core@9.2.0/node_modules/@capacitor/filesystem/dist/esm/index.js
  var esm_exports4 = {};
  __export(esm_exports4, {
    Directory: () => Directory,
    Encoding: () => Encoding,
    Filesystem: () => Filesystem,
    FilesystemDirectory: () => FilesystemDirectory,
    FilesystemEncoding: () => FilesystemEncoding
  });
  var Filesystem;
  var init_esm4 = __esm({
    "node_modules/.pnpm/@capacitor+filesystem@9.0.0_@capacitor+core@9.2.0/node_modules/@capacitor/filesystem/dist/esm/index.js"() {
      init_dist();
      init_synapse();
      init_definitions4();
      Filesystem = registerPlugin("Filesystem", {
        web: () => Promise.resolve().then(() => (init_web3(), web_exports3)).then((m) => new m.FilesystemWeb())
      });
      f();
    }
  });

  // node_modules/.pnpm/@capacitor+share@9.0.2_@capacitor+core@9.2.0/node_modules/@capacitor/share/dist/esm/definitions.js
  var init_definitions5 = __esm({
    "node_modules/.pnpm/@capacitor+share@9.0.2_@capacitor+core@9.2.0/node_modules/@capacitor/share/dist/esm/definitions.js"() {
    }
  });

  // node_modules/.pnpm/@capacitor+share@9.0.2_@capacitor+core@9.2.0/node_modules/@capacitor/share/dist/esm/web.js
  var web_exports4 = {};
  __export(web_exports4, {
    ShareWeb: () => ShareWeb
  });
  var ShareWeb;
  var init_web4 = __esm({
    "node_modules/.pnpm/@capacitor+share@9.0.2_@capacitor+core@9.2.0/node_modules/@capacitor/share/dist/esm/web.js"() {
      init_dist();
      ShareWeb = class extends WebPlugin {
        async canShare() {
          if (typeof navigator === "undefined" || !navigator.share) {
            return { value: false };
          } else {
            return { value: true };
          }
        }
        async share(options) {
          if (typeof navigator === "undefined" || !navigator.share) {
            throw this.unavailable("Share API not available in this browser");
          }
          await navigator.share({
            title: options.title,
            text: options.text,
            url: options.url
          });
          return {};
        }
      };
    }
  });

  // node_modules/.pnpm/@capacitor+share@9.0.2_@capacitor+core@9.2.0/node_modules/@capacitor/share/dist/esm/index.js
  var esm_exports5 = {};
  __export(esm_exports5, {
    Share: () => Share
  });
  var Share;
  var init_esm5 = __esm({
    "node_modules/.pnpm/@capacitor+share@9.0.2_@capacitor+core@9.2.0/node_modules/@capacitor/share/dist/esm/index.js"() {
      init_dist();
      init_definitions5();
      Share = registerPlugin("Share", {
        web: () => Promise.resolve().then(() => (init_web4(), web_exports4)).then((m) => new m.ShareWeb())
      });
    }
  });

  // src/sample-deck.json
  var sample_deck_default = {
    name: "示例词库 · 日常积累",
    words: [
      { word: "abandon", phonetic: "/əˈbændən/", meaning: "v. 放弃；抛弃", example: "He decided to abandon the plan.", forms: "过去分词 abandoned · 过去式 abandoned · 现在分词 abandoning · 第三人称单数 abandons", synonyms: "desert, desolate, empty, forsake, give, give up" },
      { word: "ability", phonetic: "/əˈbɪləti/", meaning: "n. 能力；才能", example: "She has the ability to solve problems quickly.", forms: "复数 abilities", synonyms: "power" },
      { word: "accept", phonetic: "/əkˈsept/", meaning: "vt. 接受；承认；同意", example: "She decided to accept the job offer.", forms: "过去分词 accepted · 过去式 accepted · 现在分词 accepting · 第三人称单数 accepts", synonyms: "admit, assume, bear, consent, go for, have" },
      { word: "access", phonetic: "/ˈækses/", meaning: "n. 通路；入口；接近", example: "Students can access the library database from home.", forms: "过去分词 accessed · 现在分词 accessing · 第三人称单数 accesses · 复数 accesses · 过去式 accessed", synonyms: "admittance, approach, entree, get at, memory access" },
      { word: "accurate", phonetic: "/ˈækjurət/", meaning: "adj. 正确的；精确的", example: "Please give me an accurate report of the accident.", forms: "", synonyms: "close, correct, dead on target, exact, faithful, hi-fi" },
      { word: "achieve", phonetic: "/əˈtʃiːv/", meaning: "v. 实现；达到", example: "Hard work helped him achieve his goal.", forms: "过去分词 achieved · 现在分词 achieving · 过去式 achieved · 第三人称单数 achieves", synonyms: "accomplish, attain, reach" },
      { word: "adapt", phonetic: "/əˈdæpt/", meaning: "vt. 使适应；改编", example: "It takes time to adapt to a new environment.", forms: "过去分词 adapted · 现在分词 adapting · 过去式 adapted · 第三人称单数 adapts", synonyms: "accommodate, adjust, conform, embrace, espouse, rewrite" },
      { word: "adjust", phonetic: "/əˈdʒʌst/", meaning: "vt. 调整；使适应于；校准", example: "You can adjust the seat to make yourself comfortable.", forms: "过去分词 adjusted · 现在分词 adjusting · 过去式 adjusted · 第三人称单数 adjusts", synonyms: "adapt, align, aline, conform, line up, set" },
      { word: "admire", phonetic: "/ədˈmaiə/", meaning: "vt. 赞美；钦佩；爱慕", example: "I really admire her courage and patience.", forms: "过去式 admired · 过去分词 admired · 现在分词 admiring · 第三人称单数 admires", synonyms: "look up to" },
      { word: "advance", phonetic: "/ədˈvɑːns/", meaning: "n. 前进；进展；行过的路程", example: "We should book the tickets in advance.", forms: "复数 advances · 过去分词 advanced · 过去式 advanced · 现在分词 advancing · 第三人称单数 advances", synonyms: "advanced, advancement, approach, beforehand, betterment, boost" },
      { word: "advantage", phonetic: "/ədˈvɑːntidʒ/", meaning: "n. 优点；便利；好处", example: "Living near the school has a big advantage.", forms: "复数 advantages · 过去分词 advantaged · 现在分词 advantaging · 过去式 advantaged · 第三人称单数 advantages", synonyms: "vantage" },
      { word: "adventure", phonetic: "/ədˈventʃə(r)/", meaning: "n. 冒险；奇遇", example: "They went on an adventure in the mountains.", forms: "复数 adventures · 现在分词 adventuring · 过去式 adventured · 第三人称单数 adventures · 过去分词 adventured", synonyms: "chance, dangerous undertaking, escapade, gamble, hazard, jeopardize" },
      { word: "afford", phonetic: "/əˈfɒːd/", meaning: "vt. 买得起；足以；给予", example: "I can't afford a new car right now.", forms: "过去分词 afforded · 第三人称单数 affords · 过去式 afforded · 现在分词 affording", synonyms: "give, open, yield" },
      { word: "afraid", phonetic: "/əˈfreid/", meaning: "adj. 害怕的；恐怕的；遗憾的", example: "Don't be afraid of making mistakes.", forms: "", synonyms: "concerned, disinclined" },
      { word: "agriculture", phonetic: "/ˈægrikʌltʃə/", meaning: "n. 农业", example: "Agriculture is still important in many countries.", forms: "", synonyms: "agribusiness, agriculture department, department of agriculture, farming, husbandry" },
      { word: "allow", phonetic: "/əˈlau/", meaning: "vt. 允许；同意给予；承认", example: "My parents allow me to stay up late on weekends.", forms: "过去分词 allowed · 现在分词 allowing · 第三人称单数 allows · 过去式 allowed", synonyms: "admit, allow for, appropriate, countenance, earmark, give up" },
      { word: "analyze", phonetic: "/ˈænəlaiz/", meaning: "vt. 分析；细察；分解", example: "Scientists analyze the data to find patterns.", forms: "过去分词 analyzed · 现在分词 analyzing · 过去式 analyzed · 第三人称单数 analyzes", synonyms: "analyse, break down, dissect, examine, psychoanalyse, psychoanalyze" },
      { word: "ancient", phonetic: "/ˈeinʃənt/", meaning: "adj. 古代的；古老的；年老的", example: "We visited an ancient city with a long history.", forms: "复数 ancients", synonyms: "age-old, antique, old, past" },
      { word: "announce", phonetic: "/əˈnauns/", meaning: "vt. 宣布；声称；显示", example: "The school will announce the results next week.", forms: "过去式 announced · 过去分词 announced · 现在分词 announcing · 第三人称单数 announces", synonyms: "annunciate, declare, denote, foretell, harbinger, herald" },
      { word: "annual", phonetic: "/ˈænjuəl/", meaning: "n. 年刊；年报", example: "The company holds an annual meeting every December.", forms: "复数 annuals", synonyms: "one-year, yearbook, yearly" },
      { word: "anxious", phonetic: "/ˈæŋʃəs/", meaning: "adj. 忧虑的；发愁的；渴望的", example: "She felt anxious before the exam.", forms: "", synonyms: "apprehensive, dying, nervous, troubled, uneasy, unquiet" },
      { word: "apologize", phonetic: "/əˈpɒlədʒaiz/", meaning: "vi. 道歉；辩解", example: "You should apologize to him for being late.", forms: "过去式 apologized · 现在分词 apologizing · 第三人称单数 apologizes · 过去分词 apologized", synonyms: "apologise, excuse, justify, rationalize" },
      { word: "appeal", phonetic: "/əˈpiːl/", meaning: "n. 恳求；诉请；上诉", example: "The new policy appeals to young people.", forms: "复数 appeals · 过去式 appealed · 现在分词 appealing · 过去分词 appealed · 第三人称单数 appeals", synonyms: "appealingness, attract, charm, collection, entreaty, ingathering" },
      { word: "apply", phonetic: "/əˈplai/", meaning: "vt. 涂；应用", example: "He plans to apply for a scholarship.", forms: "过去分词 applied · 第三人称单数 applies · 现在分词 applying · 过去式 applied", synonyms: "employ, enforce, give, go for, hold, implement" },
      { word: "appreciate", phonetic: "/əˈpriːʃieit/", meaning: "vt. 赏识；鉴别；为...而感激", example: "I really appreciate your help.", forms: "过去分词 appreciated · 过去式 appreciated · 现在分词 appreciating · 第三人称单数 appreciates", synonyms: "prize, revalue, take account, treasure, value" },
      { word: "approach", phonetic: "/əˈprəutʃ/", meaning: "n. 接近；入门", example: "We need a new approach to solve this problem.", forms: "复数 approaches · 过去式 approached · 现在分词 approaching · 过去分词 approached · 第三人称单数 approaches", synonyms: "access, advance, approach path, approach shot, approaching, attack" },
      { word: "appropriate", phonetic: "/əˈprəupriət/", meaning: "adj. 适当的", example: "Wear appropriate clothes for the interview.", forms: "过去分词 appropriated · 第三人称单数 appropriates · 过去式 appropriated · 现在分词 appropriating", synonyms: "advantageous, allow, apposite, apropos, apt, befitting" },
      { word: "approve", phonetic: "/əˈpruːv/", meaning: "vt. 赞同；核准；为...提供证据", example: "My parents approve of my study plan.", forms: "过去分词 approved · 过去式 approved · 现在分词 approving · 第三人称单数 approves", synonyms: "ok, okay, sanction" },
      { word: "argue", phonetic: "/ˈɑːgju/", meaning: "vi. 提出理由；争论；辩论", example: "The two sides argue about the cost.", forms: "过去分词 argued · 过去式 argued · 第三人称单数 argues · 现在分词 arguing", synonyms: "contend, debate, fence, indicate, reason" },
      { word: "arrange", phonetic: "/əˈreindʒ/", meaning: "v. 安排；排列；达成协议", example: "Let's arrange a meeting for tomorrow morning.", forms: "过去分词 arranged · 现在分词 arranging · 过去式 arranged · 第三人称单数 arranges", synonyms: "bring about, coif, coiffe, coiffure, do, dress" },
      { word: "assume", phonetic: "/əˈsjuːm/", meaning: "vt. 假定；承担；呈现", example: "Don't assume that everyone agrees with you.", forms: "过去分词 assumed · 现在分词 assuming · 过去式 assumed · 第三人称单数 assumes", synonyms: "accept, acquire, adopt, arrogate, bear, don" },
      { word: "attach", phonetic: "/əˈtætʃ/", meaning: "vt. 附上；使依附；使附属", example: "Please attach your photo to the application form.", forms: "过去分词 attached · 现在分词 attaching · 第三人称单数 attaches · 过去式 attached", synonyms: "confiscate, impound, seize, sequester" },
      { word: "attempt", phonetic: "/əˈtempt/", meaning: "n. 尝试；企图", example: "He made an attempt to climb the mountain.", forms: "复数 attempts · 现在分词 attempting · 过去分词 attempted · 过去式 attempted · 第三人称单数 attempts", synonyms: "assay, attack, effort, endeavor, endeavour, essay" },
      { word: "attitude", phonetic: "/ˈætitjuːd/", meaning: "n. 态度；看法；姿势", example: "A positive attitude helps you learn faster.", forms: "复数 attitudes", synonyms: "mental attitude, position, posture" },
      { word: "attract", phonetic: "/əˈtrækt/", meaning: "vt. 吸引；诱惑", example: "The beautiful scenery attracts many tourists.", forms: "过去分词 attracted · 过去式 attracted · 第三人称单数 attracts · 现在分词 attracting", synonyms: "appeal, draw, draw in, fetch, pull, pull in" },
      { word: "audience", phonetic: "/ˈɒːdiəns/", meaning: "n. 听众；观众；读者", example: "The audience clapped loudly at the end of the show.", forms: "复数 audiences", synonyms: "consultation, hearing, interview" },
      { word: "available", phonetic: "/əˈveiləbl/", meaning: "adj. 可利用的；可获得的；有效的", example: "The book is available in the school library.", forms: "", synonyms: "accessible, acquirable, addressable, disposable, easy, for sale" },
      { word: "avoid", phonetic: "/əˈvɒid/", meaning: "vt. 避免；防止；撤消", example: "Try to avoid eating too much sugar.", forms: "过去分词 avoided · 现在分词 avoiding · 过去式 avoided · 第三人称单数 avoids", synonyms: "abstain from, annul, avert, debar, deflect, desist from" },
      { word: "balance", phonetic: "/ˈbæləns/", meaning: "n. 平衡；差额", example: "It is important to balance work and rest.", forms: "过去分词 balanced · 现在分词 balancing · 复数 balances · 第三人称单数 balances · 过去式 balanced", synonyms: "correspondence, counterbalance, counterpoise, counterweight, equaliser, equalizer" },
      { word: "behave", phonetic: "/biˈheiv/", meaning: "vi. 举止端正；行为规矩", example: "The children behaved well at the party.", forms: "现在分词 behaving · 过去式 behaved · 过去分词 behaved · 第三人称单数 behaves", synonyms: "acquit, act, bear, carry, comport, conduct" },
      { word: "belief", phonetic: "/biˈliːf/", meaning: "n. 信念；相信；信仰", example: "She has a strong belief in herself.", forms: "复数 beliefs", synonyms: "dogma, feeling, impression, notion, tenet" },
      { word: "belong", phonetic: "/biˈlɒŋ/", meaning: "vi. 属于；合适", example: "These books belong to the school library.", forms: "现在分词 belonging · 过去式 belonged · 第三人称单数 belongs · 过去分词 belonged", synonyms: "consist, dwell, go, lie, lie in" },
      { word: "benefit", phonetic: "/ˈbenɪfɪt/", meaning: "n. 好处；利益 v. 有益于", example: "Reading brings many benefits.", forms: "复数 benefits · 过去分词 benefited · 第三人称单数 benefits · 过去式 benefited · 现在分词 benefiting", synonyms: "do good, gain, profit, welfare" },
      { word: "brave", phonetic: "/breiv/", meaning: "adj. 勇敢的；美好的；华丽的", example: "The brave firefighter saved the child.", forms: "过去式 braved · 比较级 braver · 最高级 bravest · 现在分词 braving · 过去分词 braved · 第三人称单数 braves · 复数 braves", synonyms: "audacious, bold, brave out, braw, colorful, courageous" },
      { word: "brief", phonetic: "/briːf/", meaning: "n. 摘要；简报", example: "He gave a brief introduction to the topic.", forms: "过去分词 briefed · 复数 briefs · 现在分词 briefing · 最高级 briefest · 比较级 briefer · 过去式 briefed · 第三人称单数 briefs", synonyms: "abbreviated, concise, legal brief, little, short" },
      { word: "brilliant", phonetic: "/ˈbrɪliənt/", meaning: "adj. 灿烂的；杰出的", example: "She had a brilliant idea.", forms: "复数 brilliants", synonyms: "brainy, bright, colorful, colourful, glorious, impressive" },
      { word: "calm", phonetic: "/kɑːm/", meaning: "n. 平稳；风平浪静", example: "Try to stay calm during the interview.", forms: "比较级 calmer · 现在分词 calming · 过去式 calmed · 过去分词 calmed · 第三人称单数 calms", synonyms: "becalm, calm down, calmness, chill out, composed, composure" },
      { word: "cancel", phonetic: "/ˈkænsəl/", meaning: "n. 取消；撤消；盖销(邮票)", example: "We had to cancel the trip because of the rain.", forms: "过去分词 cancelled · 过去式 cancelled · 现在分词 cancelling · 第三人称单数 cancels", synonyms: "call off, delete, invalidate, natural, offset, set off" },
      { word: "capable", phonetic: "/ˈkeipəbl/", meaning: "adj. 有能力的；能的；能干的", example: "She is capable of finishing the task alone.", forms: "", synonyms: "able, adequate, adequate to, competent, confident, equal to" },
      { word: "capture", phonetic: "/ˈkæptʃə/", meaning: "n. 抓取；战利品；捕获之物", example: "The photo captures the beauty of the sunset.", forms: "过去分词 captured · 过去式 captured · 现在分词 capturing · 第三人称单数 captures · 复数 captures", synonyms: "becharm, beguile, bewitch, captivate, catch, charm" },
      { word: "career", phonetic: "/kəˈrɪə(r)/", meaning: "n. 职业；生涯", example: "He started his career as a teacher.", forms: "复数 careers · 过去式 careered · 现在分词 careering · 第三人称单数 careers · 过去分词 careered", synonyms: "calling, life history, vocation" },
      { word: "cause", phonetic: "/kɒːz/", meaning: "n. 原因；目标", example: "Careless driving can cause serious accidents.", forms: "过去分词 caused · 现在分词 causing · 复数 causes · 过去式 caused · 第三人称单数 causes", synonyms: "campaign, case, causa, causal agency, causal agent, crusade" },
      { word: "celebrate", phonetic: "/ˈselibreit/", meaning: "v. 庆祝；祝贺；举行", example: "We celebrate the Spring Festival with our family.", forms: "现在分词 celebrating · 过去式 celebrated · 过去分词 celebrated · 第三人称单数 celebrates", synonyms: "fete, keep, lionize, observe" },
      { word: "certain", phonetic: "/ˈsəːtən/", meaning: "adj. 确定的；某一个的；必然的", example: "I am certain that he will keep his promise.", forms: "", synonyms: "careful, dependable, destined, doomed, fated, foreordained" },
      { word: "challenge", phonetic: "/ˈtʃælɪndʒ/", meaning: "n. 挑战 v. 向……挑战", example: "Learning a new language is a challenge.", forms: "复数 challenges · 过去分词 challenged · 过去式 challenged · 现在分词 challenging · 第三人称单数 challenges", synonyms: "dispute, gainsay, take exception" },
      { word: "character", phonetic: "/ˈkærəktə/", meaning: "n. 个性；字符；人物", example: "Honesty is an important part of a person's character.", forms: "复数 characters · 现在分词 charactering · 过去式 charactered · 第三人称单数 characters · 过去分词 charactered", synonyms: "case, character reference, eccentric, fiber, fibre, fictional character" },
      { word: "choose", phonetic: "/tʃuːz/", meaning: "vt. 选择；宁愿；欲", example: "You can choose any book you like.", forms: "过去分词 chosen · 过去式 chose · 现在分词 choosing · 第三人称单数 chooses", synonyms: "opt for, pick out, prefer, select, take" },
      { word: "claim", phonetic: "/kleim/", meaning: "n. 要求；要求权；断言", example: "He claims that he saw the whole thing.", forms: "过去式 claimed · 复数 claims · 第三人称单数 claims · 过去分词 claimed · 现在分词 claiming", synonyms: "arrogate, call, call for, exact, lay claim, take" },
      { word: "client", phonetic: "/ˈklaiənt/", meaning: "n. 客户；顾客；委托人", example: "The client was satisfied with our service.", forms: "复数 clients", synonyms: "customer, guest, node" },
      { word: "climate", phonetic: "/ˈklaimit/", meaning: "n. 气候；社会趋势；气候区", example: "The climate here is warm and wet all year round.", forms: "复数 climates", synonyms: "clime, mood" },
      { word: "collect", phonetic: "/kəˈlekt/", meaning: "v. 收集；聚集；集中", example: "My brother likes to collect old stamps.", forms: "过去分词 collected · 现在分词 collecting · 过去式 collected · 第三人称单数 collects", synonyms: "accumulate, amass, call for, cod, collate, compile" },
      { word: "combine", phonetic: "/kəmˈbain/", meaning: "v. (使)联合；(使)结合", example: "The course combines theory with practice.", forms: "过去分词 combined · 现在分词 combining · 第三人称单数 combines · 过去式 combined · 复数 combines", synonyms: "aggregate, blend, cartel, coalesce, combination, combining" },
      { word: "comfort", phonetic: "/ˈkʌmfət/", meaning: "n. 舒适；安慰；安慰者", example: "Her kind words brought me great comfort.", forms: "复数 comforts · 过去分词 comforted · 过去式 comforted · 现在分词 comforting · 第三人称单数 comforts", synonyms: "comfortableness, consolation, console, ease, solace, soothe" },
      { word: "command", phonetic: "/kəˈmɑːnd/", meaning: "n. 命令；指挥；控制", example: "The officer gave the command to start the march.", forms: "复数 commands · 过去式 commanded · 过去分词 commanded · 第三人称单数 commands · 现在分词 commanding", synonyms: "bid, bidding, compel, control, dictation, dominate" },
      { word: "communicate", phonetic: "/kəˈmjuːnikeit/", meaning: "vt. 显露；传达；感染", example: "We can communicate with friends online.", forms: "过去分词 communicated · 现在分词 communicating · 第三人称单数 communicates · 过去式 communicated", synonyms: "commune, convey, intercommunicate, pass, pass on, put across" },
      { word: "community", phonetic: "/kəˈmjuːniti/", meaning: "n. 社区；公众；共有", example: "Everyone in the community helped clean the park.", forms: "复数 communities", synonyms: "community of interests, local, profession, public, residential area, residential district" },
      { word: "compare", phonetic: "/kəmˈpєə/", meaning: "vt. 比较；比喻；对照", example: "Compare the two pictures and find the differences.", forms: "过去分词 compared · 现在分词 comparing · 第三人称单数 compares · 过去式 compared", synonyms: "comparability, comparison, equate, equivalence, liken" },
      { word: "compete", phonetic: "/kəmˈpiːt/", meaning: "vi. 竞争；对抗", example: "Thirty students will compete for the prize.", forms: "现在分词 competing · 过去式 competed · 第三人称单数 competes · 过去分词 competed", synonyms: "contend, vie" },
      { word: "complete", phonetic: "/kəmˈpliːt/", meaning: "adj. 完全的；十足的；完成的", example: "Please complete the form before you leave.", forms: "过去分词 completed · 过去式 completed · 现在分词 completing · 第三人称单数 completes", synonyms: "absolute, accomplished, all, all-out, all over, allover" },
      { word: "complex", phonetic: "/kəmˈpleks/", meaning: "n. 综合体；情结；络合物", example: "The problem is more complex than it looks.", forms: "复数 complexes · 过去式 complexed", synonyms: "byzantine, analyzable, building complex, colonial, complicated, composite" },
      { word: "concentrate", phonetic: "/ˈkɒnsəntreit/", meaning: "n. 浓缩；精选", example: "Turn off your phone so you can concentrate on studying.", forms: "过去分词 concentrated · 现在分词 concentrating · 过去式 concentrated · 第三人称单数 concentrates · 复数 concentrates", synonyms: "boil down, center, centralize, centre, condense, contract" },
      { word: "concern", phonetic: "/kənˈsəːn/", meaning: "n. 关心；忧虑", example: "Air pollution is a major concern for the city.", forms: "复数 concerns · 第三人称单数 concerns · 过去式 concerned · 现在分词 concerning · 过去分词 concerned", synonyms: "bear on, business, business concern, business organization, care, come to" },
      { word: "conclude", phonetic: "/kənˈkluːd/", meaning: "vt. 结束；作结论；推断", example: "The study concluded that exercise improves sleep.", forms: "过去式 concluded · 过去分词 concluded · 第三人称单数 concludes · 现在分词 concluding", synonyms: "reason, reason out, resolve" },
      { word: "condition", phonetic: "/kənˈdiʃən/", meaning: "n. 情况；条件", example: "The old house is still in good condition.", forms: "复数 conditions · 过去分词 conditioned · 现在分词 conditioning · 过去式 conditioned · 第三人称单数 conditions", synonyms: "check, circumstance, consideration, discipline, experimental condition, precondition" },
      { word: "conduct", phonetic: "/ˈkɔndʌkt, -dəkt/", meaning: "n. 行为；举动；指导", example: "The teacher asked us to conduct an experiment.", forms: "过去分词 conducted · 现在分词 conducting · 过去式 conducted · 第三人称单数 conducts", synonyms: "acquit, bear, behave, behavior, behaviour, carry" },
      { word: "confirm", phonetic: "/kənˈfəːm/", meaning: "vt. 证实；确定；批准", example: "Please confirm your seat by email.", forms: "过去分词 confirmed · 过去式 confirmed · 第三人称单数 confirms · 现在分词 confirming", synonyms: "affirm, corroborate, reassert, substantiate, support, sustain" },
      { word: "conflict", phonetic: "/ˈkɒnflikt/", meaning: "n. 战斗；冲突；矛盾", example: "They tried to solve the conflict peacefully.", forms: "复数 conflicts · 过去式 conflicted · 现在分词 conflicting · 第三人称单数 conflicts · 过去分词 conflicted", synonyms: "battle, contravene, difference, difference of opinion, dispute, engagement" },
      { word: "confuse", phonetic: "/kənˈfjuːz/", meaning: "vt. 使混乱；使狼狈；使困惑", example: "The similar spellings often confuse learners.", forms: "过去分词 confused · 现在分词 confusing · 第三人称单数 confuses · 过去式 confused", synonyms: "bedevil, befuddle, blur, confound, consternate, discombobulate" },
      { word: "connect", phonetic: "/kəˈnekt/", meaning: "v. 连接；联合；联系", example: "This bridge connects the two villages.", forms: "过去分词 connected · 现在分词 connecting · 第三人称单数 connects · 过去式 connected", synonyms: "associate, get in touch, join, link, plug in, relate" },
      { word: "conscious", phonetic: "/ˈkɒnʃəs/", meaning: "adj. 有意识的；知觉的；觉察的", example: "She was conscious of the danger ahead.", forms: "", synonyms: "alert, intended, self-conscious, semiconscious, sentient, witting" },
      { word: "consider", phonetic: "/kənˈsidŋ/", meaning: "v. 考虑；思考；认为", example: "You should consider your parents' advice.", forms: "过去分词 considered · 现在分词 considering · 过去式 considered · 第三人称单数 considers", synonyms: "believe, conceive, count, deal, debate, deliberate" },
      { word: "consist", phonetic: "/kənˈsist/", meaning: "vi. 组成；存在于；一致", example: "The team consists of five students.", forms: "第三人称单数 consists · 现在分词 consisting · 过去式 consisted · 过去分词 consisted", synonyms: "belong, dwell, lie, lie in" },
      { word: "constant", phonetic: "/ˈkɒnstənt/", meaning: "n. 常数；恒量", example: "The constant noise made it hard to sleep.", forms: "复数 constants", synonyms: "ceaseless, changeless, constant quantity, continual, continuous, faithful" },
      { word: "contain", phonetic: "/kənˈtein/", meaning: "vt. 包含；容纳；控制", example: "This box contains old letters and photos.", forms: "第三人称单数 contains · 现在分词 containing · 过去式 contained · 过去分词 contained", synonyms: "arrest, bear, carry, check, comprise, control" },
      { word: "continue", phonetic: "/kənˈtinjuː/", meaning: "vi. 继续；延续；延长", example: "Let's continue the discussion after lunch.", forms: "过去式 continued · 第三人称单数 continues · 过去分词 continued · 现在分词 continuing", synonyms: "bear on, carry on, go along, go forward, go on, keep" },
      { word: "contribute", phonetic: "/kənˈtribjuːt/", meaning: "vt. 有助于；捐助；投稿", example: "Everyone can contribute to protecting the environment.", forms: "过去分词 contributed · 现在分词 contributing · 过去式 contributed · 第三人称单数 contributes", synonyms: "add, bestow, bring, chip in, conduce, give" },
      { word: "control", phonetic: "/kənˈtrəul/", meaning: "n. 控制；管理；克制", example: "He lost control of the car on the icy road.", forms: "复数 controls · 过去分词 controlled · 现在分词 controlling · 第三人称单数 controls · 过去式 controlled", synonyms: "ascendance, ascendancy, ascendence, ascendency, ascertain, assure" },
      { word: "convince", phonetic: "/kənˈvins/", meaning: "vt. 说服；使相信", example: "She tried to convince me to join the club.", forms: "过去分词 convinced · 过去式 convinced · 现在分词 convincing · 第三人称单数 convinces", synonyms: "convert, turn, win over" },
      { word: "cooperate", phonetic: "/kəuˈɒpəreit/", meaning: "vi. 合作；协力；配合", example: "The two companies agreed to cooperate on the project.", forms: "现在分词 cooperating · 过去式 cooperated · 过去分词 cooperated · 第三人称单数 cooperates", synonyms: "collaborate, get together, join forces" },
      { word: "courage", phonetic: "/ˈkʌridʒ/", meaning: "n. 勇气；胆量", example: "It takes courage to admit your mistakes.", forms: "", synonyms: "bravery, courageousness" },
      { word: "create", phonetic: "/kriːˈeit/", meaning: "vt. 创造；建造；引起", example: "The artist used paper to create a beautiful bird.", forms: "过去分词 created · 现在分词 creating · 第三人称单数 creates · 过去式 created", synonyms: "make, produce" },
      { word: "creative", phonetic: "/kriːˈeitiv/", meaning: "adj. 有创造力的；创作的；产生的", example: "She is a creative writer with many fresh ideas.", forms: "复数 creatives", synonyms: "constructive, fanciful, fictive, generative, imaginative, ingenious" },
      { word: "culture", phonetic: "/ˈkʌltʃə/", meaning: "n. 文化；修养；耕种", example: "Food is an important part of Chinese culture.", forms: "复数 cultures · 过去分词 cultured · 现在分词 culturing", synonyms: "acculturation" },
      { word: "curious", phonetic: "/ˈkjʊəriəs/", meaning: "adj. 好奇的", example: "Children are curious about the world.", forms: "比较级 curiouser", synonyms: "funny, inquisitive, interested, nosey, nosy, odd" },
      { word: "damage", phonetic: "/ˈdæmidʒ/", meaning: "n. 损害；伤害", example: "The storm caused serious damage to the crops.", forms: "复数 damages · 过去分词 damaged · 现在分词 damaging · 过去式 damaged · 第三人称单数 damages", synonyms: "equipment casualty, harm, hurt, impairment, legal injury, price" },
      { word: "debate", phonetic: "/diˈbeit/", meaning: "n. 辩论；讨论", example: "We had a debate about online learning.", forms: "复数 debates · 过去分词 debated · 现在分词 debating · 过去式 debated · 第三人称单数 debates", synonyms: "argue, argument, consider, contend, deliberate, disputation" },
      { word: "decide", phonetic: "/diˈsaid/", meaning: "v. 决定；判决", example: "They decided to go hiking this weekend.", forms: "过去式 decided · 过去分词 decided · 现在分词 deciding · 第三人称单数 decides", synonyms: "determine, resolve, settle" },
      { word: "declare", phonetic: "/diˈklєə/", meaning: "v. 宣布；声明；申报", example: "The government declared the area a national park.", forms: "过去式 declared · 过去分词 declared · 现在分词 declaring · 第三人称单数 declares", synonyms: "adjudge, announce, break, bring out, disclose, discover" },
      { word: "decrease", phonetic: "/ˈdiːkriːs/", meaning: "n. 减少；减少量", example: "The number of smokers has decreased in recent years.", forms: "过去分词 decreased · 第三人称单数 decreases · 过去式 decreased · 现在分词 decreasing · 复数 decreases", synonyms: "decrement, diminish, diminution, drop-off, fall, lessen" },
      { word: "define", phonetic: "/diˈfain/", meaning: "vt. 定义；规定；使明确", example: "It is hard to define happiness in one sentence.", forms: "过去分词 defined · 现在分词 defining · 过去式 defined · 第三人称单数 defines", synonyms: "delimit, delimitate, delineate, specify" },
      { word: "degree", phonetic: "/diˈgriː/", meaning: "n. 程度；度数；学位", example: "She received her degree from a famous university.", forms: "复数 degrees", synonyms: "academic degree, arcdegree, grade, level, point, stage" },
      { word: "delight", phonetic: "/dɪˈlaɪt/", meaning: "n. 高兴；愉快 v. 使高兴", example: "The news filled her with delight.", forms: "复数 delights · 过去式 delighted · 现在分词 delighting · 过去分词 delighted · 第三人称单数 delights", synonyms: "delectation, enchant, enjoy, enrapture, enthral, enthrall" },
      { word: "demand", phonetic: "/diˈmɑːnd/", meaning: "n. 要求；需求；需要", example: "The demand for clean energy is growing.", forms: "复数 demands · 过去式 demanded · 现在分词 demanding · 过去分词 demanded · 第三人称单数 demands", synonyms: "ask, call for, exact, involve, necessitate, need" },
      { word: "describe", phonetic: "/diˈskraib/", meaning: "vt. 描述；描绘；画", example: "Can you describe what happened that night?", forms: "过去分词 described · 过去式 described · 第三人称单数 describes · 现在分词 describing", synonyms: "delineate, depict, discover, distinguish, draw, identify" },
      { word: "deserve", phonetic: "/diˈzəːv/", meaning: "vt. 该得到；值得", example: "You deserve a rest after all that work.", forms: "第三人称单数 deserves · 过去式 deserved · 过去分词 deserved · 现在分词 deserving", synonyms: "merit, rate" },
      { word: "design", phonetic: "/diˈzain/", meaning: "n. 设计；图样；方案", example: "The building was designed by a young architect.", forms: "过去分词 designed · 复数 designs · 过去式 designed · 现在分词 designing · 第三人称单数 designs", synonyms: "aim, blueprint, conception, contrive, designing, excogitation" },
      { word: "desire", phonetic: "/diˈzaiə/", meaning: "n. 欲望；要求", example: "He has a strong desire to travel the world.", forms: "复数 desires · 过去分词 desired · 过去式 desired · 第三人称单数 desires · 现在分词 desiring", synonyms: "hope, trust, want" },
      { word: "despite", phonetic: "/diˈspait/", meaning: "n. 轻视；憎恨", example: "Despite the rain, they continued the game.", forms: "", synonyms: "in spite of, maugre" },
      { word: "determine", phonetic: "/dɪˈtɜːmɪn/", meaning: "v. 决定；确定；下定决心", example: "She was determined to finish the race.", forms: "过去分词 determined · 现在分词 determining · 第三人称单数 determines · 过去式 determined", synonyms: "ascertain, check, decide, find, find out, fix" },
      { word: "develop", phonetic: "/diˈveləp/", meaning: "vt. 发展；使发达；进步", example: "Reading helps develop your imagination.", forms: "过去分词 developed · 现在分词 developing · 过去式 developed · 第三人称单数 develops", synonyms: "acquire, arise, break, civilize, educate, evolve" },
      { word: "differ", phonetic: "/ˈdifə/", meaning: "vi. 不一致；不同", example: "The two answers differ in the last step.", forms: "第三人称单数 differs · 过去式 differed · 现在分词 differing · 过去分词 differed", synonyms: "disagree, take issue" },
      { word: "direct", phonetic: "/diˈrekt/", meaning: "adj. 直接的；坦白的", example: "There is a direct train to the airport.", forms: "过去分词 directed · 现在分词 directing · 过去式 directed · 第三人称单数 directs", synonyms: "absolute, address, aim, bluff, blunt, calculate" },
      { word: "discover", phonetic: "/disˈkʌvə/", meaning: "vt. 发现；找到；暴露", example: "Scientists discovered a new kind of insect.", forms: "过去式 discovered · 过去分词 discovered · 现在分词 discovering · 第三人称单数 discovers", synonyms: "break, bring out, chance on, chance upon, come across, come upon" },
      { word: "discuss", phonetic: "/disˈkʌs/", meaning: "vt. 讨论；论述", example: "Let's discuss the problem after class.", forms: "过去分词 discussed · 现在分词 discussing · 过去式 discussed · 第三人称单数 discusses", synonyms: "discourse, talk about, talk over" },
      { word: "display", phonetic: "/disˈplei/", meaning: "n. 显示；陈列；炫耀", example: "The museum displays ancient Chinese art.", forms: "过去分词 displayed · 复数 displays · 现在分词 displaying · 第三人称单数 displays · 过去式 displayed", synonyms: "exhibit, expose, presentation, reveal, show, showing" },
      { word: "distance", phonetic: "/ˈdistəns/", meaning: "n. 距离；远方；遥远", example: "The school is within walking distance of my home.", forms: "复数 distances · 现在分词 distancing · 过去分词 distanced · 过去式 distanced · 第三人称单数 distances", synonyms: "aloofness, length, outdistance, outstrip, space" },
      { word: "divide", phonetic: "/diˈvaid/", meaning: "vi. 分开；分配；分裂", example: "Please divide the cake into eight equal pieces.", forms: "过去分词 divided · 现在分词 dividing · 过去式 divided · 第三人称单数 divides · 复数 divides", synonyms: "carve up, dissever, disunite, fraction, part, separate" },
      { word: "doubt", phonetic: "/daut/", meaning: "n. 怀疑；疑惑", example: "I have no doubt that she will succeed.", forms: "复数 doubts · 过去式 doubted · 过去分词 doubted · 现在分词 doubting · 第三人称单数 doubts", synonyms: "distrust, doubtfulness, dubiety, dubiousness, incertitude, question" },
      { word: "efficient", phonetic: "/ɪˈfɪʃnt/", meaning: "adj. 高效的；有效率的", example: "The new method is more efficient.", forms: "", synonyms: "businesslike, competent, economic, economical, effective, expeditious" },
      { word: "effort", phonetic: "/ˈefət/", meaning: "n. 努力；成就", example: "Your effort will pay off in the end.", forms: "复数 efforts", synonyms: "attempt, campaign, cause, crusade, deed, drive" },
      { word: "elegant", phonetic: "/ˈelɪɡənt/", meaning: "adj. 优雅的；文雅的", example: "She wore an elegant dress.", forms: "", synonyms: "bijou, courtly, dandified, dandyish, de luxe, deluxe" },
      { word: "embrace", phonetic: "/ɪmˈbreɪs/", meaning: "v. 拥抱；欣然接受", example: "We should embrace new technology.", forms: "现在分词 embracing · 过去式 embraced · 第三人称单数 embraces · 过去分词 embraced · 复数 embraces", synonyms: "adapt, bosom, comprehend, cover, embracing, encompass" },
      { word: "emotion", phonetic: "/iˈməuʃən/", meaning: "n. 情绪；激动；强烈的情感", example: "Music can express strong emotion.", forms: "复数 emotions", synonyms: "affect, feeling" },
      { word: "employ", phonetic: "/imˈplɒi/", meaning: "n. 雇用", example: "The factory employs more than 500 workers.", forms: "过去分词 employed · 第三人称单数 employs · 过去式 employed · 现在分词 employing", synonyms: "apply, employment, engage, hire, use, utilise" },
      { word: "enable", phonetic: "/iˈneibl/", meaning: "vt. 使能够", example: "The new tool enables us to work faster.", forms: "第三人称单数 enables · 过去式 enabled · 现在分词 enabling · 过去分词 enabled", synonyms: "activate, turn on, allow, authorize, let, permit" },
      { word: "encourage", phonetic: "/ɪnˈkʌrɪdʒ/", meaning: "v. 鼓励；促进", example: "My parents encourage me to read more.", forms: "过去分词 encouraged · 过去式 encouraged · 第三人称单数 encourages · 现在分词 encouraging", synonyms: "advance, boost, further, promote" },
      { word: "energy", phonetic: "/ˈenədʒi/", meaning: "n. 精力；精神；活力", example: "Solar energy is clean and renewable.", forms: "复数 energies", synonyms: "department of energy, energy department, get-up-and-go, push, vigor, vigour" },
      { word: "engage", phonetic: "/inˈgeidʒ/", meaning: "vi. 答应；从事；交战", example: "He strongly engaged the audience in his speech.", forms: "过去分词 engaged · 过去式 engaged · 现在分词 engaging · 第三人称单数 engages", synonyms: "absorb, affiance, betroth, charter, employ, engross" },
      { word: "enough", phonetic: "/iˈnʌf/", meaning: "n. 充足；够；很多", example: "We don't have enough time to finish the project.", forms: "", synonyms: "adequate, decent, plenty, sufficiency, sufficient" },
      { word: "ensure", phonetic: "/inˈʃuə/", meaning: "vt. 确定；保证；担保", example: "Please ensure that the door is locked.", forms: "现在分词 ensuring · 第三人称单数 ensures · 过去式 ensured · 过去分词 ensured", synonyms: "ascertain, assure, check, control, guarantee, insure" },
      { word: "environment", phonetic: "/inˈvairənmənt/", meaning: "n. 环境；外界；围绕", example: "We should protect the environment for future generations.", forms: "复数 environments", synonyms: "environs, surround, surroundings" },
      { word: "equal", phonetic: "/ˈiːkwəl/", meaning: "n. 对手；匹敌；同辈", example: "Everyone should have equal opportunities in education.", forms: "第三人称单数 equals · 复数 equals · 过去分词 equalled · 过去式 equalled · 现在分词 equalling", synonyms: "balanced, be, close, coequal, compeer, coordinate" },
      { word: "escape", phonetic: "/iˈskeip/", meaning: "n. 逃亡；避难设备；逃跑", example: "The bird escaped from the cage.", forms: "过去式 escaped · 过去分词 escaped · 现在分词 escaping · 第三人称单数 escapes · 复数 escapes", synonyms: "break loose, dodging, elude, escape cock, escape valve, escapism" },
      { word: "essential", phonetic: "/ɪˈsenʃl/", meaning: "adj. 必要的；本质的", example: "Water is essential for life.", forms: "复数 essentials", synonyms: "all-important, all important, basal, basic, biogenic, constitutional" },
      { word: "establish", phonetic: "/iˈstæbliʃ/", meaning: "vt. 建立；确立；制定", example: "The club was established in 1998.", forms: "过去分词 established · 现在分词 establishing · 过去式 established · 第三人称单数 establishes", synonyms: "base, build, constitute, demonstrate, found, give" },
      { word: "estimate", phonetic: "/ˈestimeit/", meaning: "n. 估计；判断", example: "Experts estimate that the work will take two weeks.", forms: "过去分词 estimated · 复数 estimates · 过去式 estimated · 第三人称单数 estimates · 现在分词 estimating", synonyms: "appraisal, approximate, approximation, calculate, count on, estimation" },
      { word: "event", phonetic: "/iˈvent/", meaning: "n. 事件；结果；事情的进程", example: "The sports event attracted thousands of people.", forms: "复数 events", synonyms: "case" },
      { word: "evidence", phonetic: "/ˈevidəns/", meaning: "n. 根据；证据；迹象", example: "There is no evidence that he broke the window.", forms: "过去分词 evidenced · 复数 evidences · 现在分词 evidencing · 过去式 evidenced · 第三人称单数 evidences", synonyms: "ascertain, attest, bear witness, certify, demonstrate, grounds" },
      { word: "exact", phonetic: "/igˈzækt/", meaning: "adj. 精确的；准确的；精密的", example: "Can you tell me the exact time of the meeting?", forms: "过去分词 exacted · 过去式 exacted · 第三人称单数 exacts · 现在分词 exacting", synonyms: "accurate, call for, claim, correct, demand, direct" },
      { word: "examine", phonetic: "/igˈzæmin/", meaning: "v. 检查；调查；考试", example: "The doctor examined the patient carefully.", forms: "过去分词 examined · 现在分词 examining · 过去式 examined · 第三人称单数 examines", synonyms: "analyse, analyze, essay, probe, prove, study" },
      { word: "exist", phonetic: "/igˈzist/", meaning: "vi. 存在；生存；发生", example: "Such a custom still exists in some villages.", forms: "第三人称单数 exists · 过去式 existed · 过去分词 existed · 现在分词 existing", synonyms: "be, live, subsist, survive" },
      { word: "expand", phonetic: "/ikˈspænd/", meaning: "vt. 使膨胀；详述；扩张", example: "The company plans to expand its business overseas.", forms: "过去分词 expanded · 现在分词 expanding · 第三人称单数 expands · 过去式 expanded", synonyms: "amplify, blow up, boom, dilate, elaborate, enlarge" },
      { word: "expect", phonetic: "/iksˈpekt/", meaning: "vt. 预期；盼望；期待", example: "We expect the train to arrive at six.", forms: "过去分词 expected · 现在分词 expecting · 过去式 expected · 第三人称单数 expects", synonyms: "anticipate, ask, await, bear, carry, gestate" },
      { word: "experience", phonetic: "/ikˈspiəriəns/", meaning: "n. 经历；经验；体验", example: "The trip gave me a new experience of village life.", forms: "复数 experiences · 过去分词 experienced · 现在分词 experiencing · 过去式 experienced · 第三人称单数 experiences", synonyms: "feel, get, go through, have, know, live" },
      { word: "expert", phonetic: "/ˈekspəːt/", meaning: "n. 专家；行家", example: "She is an expert in computer science.", forms: "复数 experts", synonyms: "adept, good, practiced, professional, proficient, skilful" },
      { word: "explore", phonetic: "/ɪkˈsplɔː(r)/", meaning: "v. 探索；探究", example: "We explored the old town on foot.", forms: "现在分词 exploring · 过去分词 explored · 第三人称单数 explores · 过去式 explored", synonyms: "research, search" },
      { word: "express", phonetic: "/ikˈspres/", meaning: "n. 快车；快递；专使", example: "Words cannot express how grateful I am.", forms: "过去分词 expressed · 现在分词 expressing · 过去式 expressed · 第三人称单数 expresses", synonyms: "carry, convey, evince, explicit, express bus, express mail" },
      { word: "extend", phonetic: "/ikˈstend/", meaning: "v. 扩充；延伸；伸展", example: "They plan to extend the library opening hours.", forms: "过去分词 extended · 现在分词 extending · 第三人称单数 extends · 过去式 extended", synonyms: "broaden, carry, cover, draw out, expand, gallop" },
      { word: "familiar", phonetic: "/fəˈmiljə/", meaning: "adj. 熟悉的；常见的；亲密的", example: "I am familiar with this song.", forms: "复数 familiars", synonyms: "associate, casual, close, common, companion, comrade" },
      { word: "famous", phonetic: "/ˈfeiməs/", meaning: "adj. 出名的；极好的", example: "The city is famous for its beautiful gardens.", forms: "", synonyms: "celebrated, famed, far-famed, illustrious, known, notable" },
      { word: "favor", phonetic: "/ˈfeivə/", meaning: "n. 好意；喜爱", example: "Could you do me a favor and open the window?", forms: "第三人称单数 favors · 复数 favors · 现在分词 favoring · 过去式 favored · 过去分词 favored", synonyms: "favour, grace, honor, honour, party favor, prefer" },
      { word: "feature", phonetic: "/ˈfiːtʃə/", meaning: "n. 面孔的一部分(如眼、口等)；特征；容貌", example: "The main feature of the phone is its long battery life.", forms: "复数 features · 现在分词 featuring · 第三人称单数 features · 过去分词 featured · 过去式 featured", synonyms: "boast, characteristic, feature article, feature film, have, lineament" },
      { word: "figure", phonetic: "/ˈfigə/", meaning: "n. 数字；价格；图形", example: "The figure in the picture looks like my teacher.", forms: "复数 figures · 过去式 figured · 过去分词 figured · 第三人称单数 figures · 现在分词 figuring", synonyms: "anatomy, bod, build, calculate, chassis, cipher" },
      { word: "finance", phonetic: "/faiˈnæns/", meaning: "n. 财政；财务", example: "He studies finance at the university.", forms: "过去分词 financed · 复数 finances · 现在分词 financing · 过去式 financed · 第三人称单数 finances", synonyms: "fund" },
      { word: "flexible", phonetic: "/ˈfleksəbl/", meaning: "adj. 易曲的；灵活的；柔顺的", example: "My working hours are flexible.", forms: "", synonyms: "adaptable, bendable, compromising, conciliatory, double-jointed, elastic" },
      { word: "focus", phonetic: "/ˈfəʊkəs/", meaning: "n. 焦点 v. 集中", example: "Please focus on your studies.", forms: "过去分词 focused · 现在分词 focusing · 第三人称单数 focuses · 过去式 focused · 复数 foci", synonyms: "center, centering, centre, concenter, concentrate, focal point" },
      { word: "force", phonetic: "/fɒːs/", meaning: "n. 力量；武力；势力", example: "The wind was so strong that it forced us to stay inside.", forms: "复数 forces · 过去分词 forced · 过去式 forced · 现在分词 forcing · 第三人称单数 forces", synonyms: "coerce, draw, drive, effect, forcefulness, impel" },
      { word: "forget", phonetic: "/fəˈget/", meaning: "vt. 忘记；忽略；忘", example: "Don't forget to bring your dictionary.", forms: "过去分词 forgotten · 过去式 forgot · 现在分词 forgetting · 第三人称单数 forgets", synonyms: "blank out, block, bury, draw a blank, leave" },
      { word: "fortune", phonetic: "/ˈfɒːtʃən/", meaning: "n. 财富；运气；兴隆", example: "He made a fortune by selling tea.", forms: "复数 fortunes", synonyms: "chance, circumstances, destiny, fate, hazard, lot" },
      { word: "freedom", phonetic: "/ˈfriːdəm/", meaning: "n. 自由；坦率；特权", example: "Birds enjoy the freedom of the sky.", forms: "复数 freedoms", synonyms: "exemption" },
      { word: "frequent", phonetic: "/ˈfriːkwənt/", meaning: "adj. 时常发生的；频繁的；快速的", example: "Frequent practice makes perfect.", forms: "过去分词 frequented · 过去式 frequented · 现在分词 frequenting · 第三人称单数 frequents", synonyms: "buy at, common, patronize, predominant, prevailing, regular" },
      { word: "function", phonetic: "/ˈfʌŋkʃən/", meaning: "n. 官能；职务；功能", example: "The main function of the heart is to pump blood.", forms: "复数 functions · 现在分词 functioning · 过去式 functioned · 第三人称单数 functions · 过去分词 functioned", synonyms: "go, mathematical function, office, officiate, operate, part" },
      { word: "gain", phonetic: "/gein/", meaning: "n. 增益；获得；利润", example: "You will gain a lot from reading this book.", forms: "过去分词 gained · 复数 gains · 过去式 gained · 现在分词 gaining · 第三人称单数 gains", synonyms: "addition, advance, amplification, arrive at, attain, benefit" },
      { word: "gather", phonetic: "/ˈgæðə/", meaning: "n. 集合；聚集", example: "The students gathered in the hall for the lecture.", forms: "过去分词 gathered · 过去式 gathered · 现在分词 gathering · 第三人称单数 gathers", synonyms: "accumulate, amass, assemble, collect, conglomerate, congregate" },
      { word: "general", phonetic: "/ˈdʒenərəl/", meaning: "n. 一般；将军；大体", example: "In general, the plan is practical.", forms: "复数 generals", synonyms: "all-purpose, broad, common, comprehensive, cosmopolitan, ecumenical" },
      { word: "generous", phonetic: "/ˈdʒenərəs/", meaning: "adj. 慷慨的；大方的", example: "He is generous with his time.", forms: "", synonyms: "ample, benevolent, big, bighearted, bounteous, bountiful" },
      { word: "genuine", phonetic: "/ˈdʒenjuɪn/", meaning: "adj. 真正的；真诚的", example: "She showed genuine interest in the topic.", forms: "", synonyms: "actual, attested, authentic, authenticated, bona fide, documented" },
      { word: "goal", phonetic: "/gəul/", meaning: "n. 目标；终点；得分", example: "My goal this term is to improve my English.", forms: "复数 goals", synonyms: "destination, end" },
      { word: "gradual", phonetic: "/ˈgrædʒuəl/", meaning: "adj. 逐渐的；渐增的", example: "There has been a gradual change in the weather.", forms: "", synonyms: "bit-by-bit, easy, gentle, gradational, gradatory, graduated" },
      { word: "grant", phonetic: "/grænt/", meaning: "n. 授予；授予物；允许", example: "The school granted him a scholarship.", forms: "过去分词 granted · 复数 grants · 过去式 granted · 现在分词 granting · 第三人称单数 grants", synonyms: "accord, allot, allow, assignment, award, cede" },
      { word: "guard", phonetic: "/gɑːd/", meaning: "n. 守卫者；警戒；护卫队", example: "The guard at the gate checked our tickets.", forms: "复数 guards · 过去分词 guarded · 现在分词 guarding · 第三人称单数 guards · 过去式 guarded", synonyms: "bodyguard, defend, guard duty, hold, safety, sentry duty" },
      { word: "habit", phonetic: "/ˈhæbit/", meaning: "n. 习惯；嗜好；习性", example: "Reading before bed is a good habit.", forms: "复数 habits · 现在分词 habiting · 过去式 habited · 第三人称单数 habits · 过去分词 habited", synonyms: "drug abuse, substance abuse, use, wont" },
      { word: "handle", phonetic: "/hændl/", meaning: "n. 柄；把手；把柄", example: "She knows how to handle difficult problems.", forms: "过去分词 handled · 现在分词 handling · 过去式 handled · 复数 handles · 第三人称单数 handles", synonyms: "address, care, cover, deal, do by, grip" },
      { word: "harmony", phonetic: "/ˈhɑːməni/", meaning: "n. 和谐；融洽", example: "The family lives in harmony.", forms: "复数 harmonies", synonyms: "concord, concordance, condordance, harmoniousness, musical harmony" },
      { word: "hesitate", phonetic: "/ˈheziteit/", meaning: "vi. 犹豫；迟疑；踌躇", example: "Don't hesitate to ask me if you have questions.", forms: "过去式 hesitated · 现在分词 hesitating · 第三人称单数 hesitates · 过去分词 hesitated", synonyms: "pause, swiver, waver" },
      { word: "honest", phonetic: "/ˈɒnist/", meaning: "adj. 诚实的；坦直的；可靠的", example: "He is an honest man who never tells lies.", forms: "", synonyms: "artless, dependable, downright, guileless, honorable, open" },
      { word: "honor", phonetic: "/ˈɒnə/", meaning: "n. 荣誉；头衔；信用", example: "It is a great honor to speak at the ceremony.", forms: "复数 honors · 现在分词 honoring · 过去式 honored · 第三人称单数 honors · 过去分词 honored", synonyms: "abide by, accolade, award, favor, favour, grace" },
      { word: "humor", phonetic: "/ˈhjuːmə/", meaning: "n. 幽默；诙谐；心情", example: "He has a good sense of humor.", forms: "第三人称单数 humors · 复数 humors · 现在分词 humoring · 过去式 humored · 过去分词 humored", synonyms: "humour, mood, sense of humor, sense of humour, temper, wit" },
      { word: "identify", phonetic: "/aiˈdentifai/", meaning: "vt. 识别；认为...等同于；确定", example: "Police were able to identify the man from the photo.", forms: "过去分词 identified · 现在分词 identifying · 第三人称单数 identifies · 过去式 identified", synonyms: "describe, discover, distinguish, key, key out, name" },
      { word: "ignore", phonetic: "/igˈnɒː/", meaning: "vt. 不理睬；忽视；驳回", example: "You shouldn't ignore the teacher's advice.", forms: "过去分词 ignored · 现在分词 ignoring · 过去式 ignored · 第三人称单数 ignores", synonyms: "brush aside, brush off, cold-shoulder, cut, discount, dismiss" },
      { word: "imagine", phonetic: "/iˈmædʒin/", meaning: "vt. 想像；设想；猜测", example: "Imagine what life would be like without the internet.", forms: "过去分词 imagined · 过去式 imagined · 现在分词 imagining · 第三人称单数 imagines", synonyms: "conceive of, envisage, guess, ideate, reckon, suppose" },
      { word: "impact", phonetic: "/ˈimpækt/", meaning: "n. 冲击；冲突；影响", example: "The internet has a great impact on our daily life.", forms: "复数 impacts · 过去式 impacted · 过去分词 impacted · 现在分词 impacting · 第三人称单数 impacts", synonyms: "affect, bear on, bear upon, encroachment, impingement, shock" },
      { word: "imply", phonetic: "/imˈplai/", meaning: "vt. 暗示；意味", example: "Her silence seemed to imply that she disagreed.", forms: "第三人称单数 implies · 过去分词 implied · 现在分词 implying · 过去式 implied", synonyms: "connote, entail, incriminate, inculpate, involve, mean" },
      { word: "improve", phonetic: "/ɪmˈpruːv/", meaning: "v. 改善；提高", example: "Practice will improve your writing.", forms: "过去分词 improved · 现在分词 improving · 第三人称单数 improves · 过去式 improved", synonyms: "ameliorate, amend, better, meliorate" },
      { word: "inspire", phonetic: "/ɪnˈspaɪə(r)/", meaning: "v. 激励；启发", example: "His story inspired many young people.", forms: "过去分词 inspired · 过去式 inspired · 第三人称单数 inspires · 现在分词 inspiring", synonyms: "animate, barrack, cheer, enliven, exalt, exhort" },
      { word: "journey", phonetic: "/ˈdʒɜːni/", meaning: "n. 旅行；旅程", example: "The journey to the village took three hours.", forms: "复数 journeys · 过去式 journeyed · 现在分词 journeying · 过去分词 journeyed · 第三人称单数 journeys", synonyms: "journeying, travel" },
      { word: "knowledge", phonetic: "/ˈnɒlɪdʒ/", meaning: "n. 知识；学问", example: "Knowledge is power.", forms: "复数 knowledges", synonyms: "cognition" },
      { word: "maintain", phonetic: "/meɪnˈteɪn/", meaning: "v. 维持；保养", example: "It is important to maintain a healthy lifestyle.", forms: "过去分词 maintained · 现在分词 maintaining · 过去式 maintained · 第三人称单数 maintains", synonyms: "assert, asseverate, defend, exert, hold, keep" },
      { word: "opportunity", phonetic: "/ˌɒpəˈtjuːnəti/", meaning: "n. 机会；时机", example: "Don't miss this opportunity.", forms: "复数 opportunities", synonyms: "chance" },
      { word: "patience", phonetic: "/ˈpeɪʃns/", meaning: "n. 耐心", example: "Teaching children requires patience.", forms: "", synonyms: "forbearance, longanimity, solitaire" },
      { word: "perspective", phonetic: "/pəˈspektɪv/", meaning: "n. 观点；视角", example: "Try to see it from her perspective.", forms: "复数 perspectives", synonyms: "linear perspective, position, view" },
      { word: "quality", phonetic: "/ˈkwɒləti/", meaning: "n. 质量；品质", example: "We should value quality over quantity.", forms: "复数 qualities", synonyms: "caliber, calibre, character, choice, fine, lineament" },
      { word: "remarkable", phonetic: "/rɪˈmɑːkəbl/", meaning: "adj. 非凡的；显著的", example: "She made remarkable progress this term.", forms: "", synonyms: "extraordinary, important, noteworthy, significant, singular" },
      { word: "resilient", phonetic: "/rɪˈzɪliənt/", meaning: "adj. 有韧性的；能迅速恢复的", example: "Children are often more resilient than adults.", forms: "", synonyms: "bouncy, elastic, live, lively, spirited, springy" },
      { word: "sincere", phonetic: "/sɪnˈsɪə(r)/", meaning: "adj. 真诚的", example: "Please accept my sincere thanks.", forms: "最高级 sincerest · 比较级 sincerer", synonyms: "bona fide, cordial, dear, devout, earnest, fervent" },
      { word: "strategy", phonetic: "/ˈstrætədʒi/", meaning: "n. 策略；战略", example: "We need a new strategy for the exam.", forms: "复数 strategies", synonyms: "scheme" },
      { word: "tradition", phonetic: "/trəˈdɪʃn/", meaning: "n. 传统", example: "The festival is an old tradition.", forms: "复数 traditions", synonyms: "custom" },
      { word: "valuable", phonetic: "/ˈvæljuəbl/", meaning: "adj. 有价值的；贵重的", example: "This experience was very valuable to me.", forms: "", synonyms: "important, invaluable, of import, of value, precious, priceless" },
      { word: "wander", phonetic: "/ˈwɒndə(r)/", meaning: "v. 漫步；徘徊", example: "We wandered through the quiet streets.", forms: "现在分词 wandering · 过去式 wandered · 过去分词 wandered · 第三人称单数 wanders", synonyms: "betray, cast, cheat, cheat on, cuckold, digress" },
      { word: "wisdom", phonetic: "/ˈwɪzdəm/", meaning: "n. 智慧", example: "With age comes wisdom.", forms: "复数 wisdoms", synonyms: "sapience, soundness, wiseness" }
    ]
  };

  // src/srs.js
  var DAY_MS = 24 * 60 * 60 * 1e3;
  var MIN_RETRY_MS = 10 * 60 * 1e3;
  var EASE_DEFAULT = 2.5;
  var EASE_MIN = 1.3;
  var EASE_MAX = 2.9;
  var LADDER = [1, 3, 7, 16, 35];
  function pad2(n) {
    return String(n).padStart(2, "0");
  }
  function startOfDay(ts) {
    const d = new Date(ts);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }
  function endOfDay(ts) {
    return startOfDay(ts) + DAY_MS - 1;
  }
  function dayStr(ts) {
    const d = new Date(ts);
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }
  function clampEase(e) {
    if (!Number.isFinite(e)) return EASE_DEFAULT;
    return Math.min(EASE_MAX, Math.max(EASE_MIN, e));
  }
  function newProgress() {
    return {
      due: null,
      interval: 0,
      ease: EASE_DEFAULT,
      reps: 0,
      lapses: 0,
      lastReviewAt: null,
      graduated: false,
      answered: 0,
      easy: false
    };
  }
  function applyAnswer(prev, action, now) {
    const p = { ...newProgress(), ...prev || {} };
    p.answered = (p.answered || 0) + 1;
    p.lastReviewAt = now;
    p.ease = clampEase(p.ease);
    if (action === "easy") {
      p.graduated = false;
      p.easy = true;
      p.ease = clampEase((p.ease || EASE_DEFAULT) + 0.3);
      const reps2 = (p.reps || 0) + 1;
      let interval2;
      if (reps2 < LADDER.length) {
        interval2 = LADDER[reps2];
      } else {
        const base = p.interval && p.interval > 0 ? p.interval : LADDER[LADDER.length - 1];
        interval2 = Math.max(base + 1, Math.round(base * p.ease));
      }
      interval2 = Math.min(interval2, 3650);
      p.reps = reps2;
      p.interval = interval2;
      p.due = startOfDay(now) + interval2 * DAY_MS;
      return p;
    }
    if (action === "unknown") {
      p.easy = false;
      p.interval = 0;
      p.reps = 0;
      p.lapses = (p.lapses || 0) + 1;
      p.ease = clampEase(p.ease - 0.2);
      p.due = now + MIN_RETRY_MS;
      p.graduated = false;
      return p;
    }
    p.graduated = false;
    const reps = (p.reps || 0) + 1;
    let interval;
    if (reps <= LADDER.length) {
      interval = LADDER[reps - 1];
    } else {
      const base = p.interval && p.interval > 0 ? p.interval : LADDER[LADDER.length - 1];
      interval = Math.max(base + 1, Math.round(base * p.ease));
    }
    interval = Math.min(interval, 3650);
    p.reps = reps;
    p.interval = interval;
    p.due = startOfDay(now) + interval * DAY_MS;
    return p;
  }
  function wordStatus(progress) {
    if (!progress || !progress.answered) return "new";
    if (progress.graduated || (progress.interval || 0) >= 21) return "mastered";
    return "learning";
  }

  // src/queue.js
  var LIMIT_UNLIMITED = Infinity;
  function freshToday(date) {
    return {
      date,
      queue: [],
      answers: 0,
      drill: null,
      totalReview: 0,
      totalNew: 0,
      doneReview: 0,
      doneNew: 0,
      seconds: 0,
      studied: [],
      seq: 1,
      extraRound: false,
      summaryGroup: null,
      // 重新开始今日学习用的快照：第一次作答前的单词进度与累计统计
      progressBefore: {},
      statsBefore: null
    };
  }
  function ensureToday(state2, now) {
    const ds = dayStr(now);
    const id = state2.settings.activeDeckId;
    state2.otherDays ?? (state2.otherDays = []);
    if (state2.today?.date !== ds || state2.today.deckId !== id) {
      state2.otherDays = state2.otherDays.filter((t2) => t2.date === ds);
      if (state2.today?.date === ds && state2.today.deckId && state2.decks.some((d) => d.id === state2.today.deckId)) {
        undoLog.delete(state2.today);
        state2.otherDays.push(state2.today);
      }
      const index = state2.otherDays.findIndex((t2) => t2.deckId === id);
      state2.today = index < 0 ? freshToday(ds) : state2.otherDays.splice(index, 1)[0];
      state2.today.deckId = id;
    }
    const t = state2.today;
    t.queue = Array.isArray(t.queue) ? t.queue : [];
    t.studied = Array.isArray(t.studied) ? t.studied : [];
    t.totalReview = t.totalReview || 0;
    t.totalNew = t.totalNew || 0;
    t.doneReview = t.doneReview || 0;
    t.doneNew = t.doneNew || 0;
    t.seconds = t.seconds || 0;
    t.seq = t.seq || 1;
    t.summaryGroup = Number.isFinite(t.summaryGroup) ? t.summaryGroup : null;
    if (!t.progressBefore || typeof t.progressBefore !== "object" || Array.isArray(t.progressBefore)) {
      t.progressBefore = {};
    }
    if (!t.statsBefore || typeof t.statsBefore !== "object") t.statsBefore = null;
    return t;
  }
  function makeItem(today, fields) {
    return {
      qid: today.seq++,
      wordId: fields.wordId,
      type: fields.type,
      added: !!fields.added,
      retry: !!fields.retry,
      verify: !!fields.verify,
      early: !!fields.early,
      counted: fields.counted !== false,
      done: false,
      dueAt: fields.dueAt == null ? null : fields.dueAt,
      group: Number.isFinite(fields.group) ? fields.group : 0
    };
  }
  function activeDeckWords(state2) {
    const id = state2.settings.activeDeckId;
    if (!id) return [];
    return state2.words.filter((w) => w.deckId === id);
  }
  function limitOf(value, unlimited) {
    if (unlimited) return LIMIT_UNLIMITED;
    const n = Number(value);
    if (!Number.isFinite(n)) return 0;
    return Math.max(0, Math.floor(n));
  }
  function groupSizeOf(state2) {
    const n = Number(state2.settings.groupSize);
    return Number.isFinite(n) && n >= 1 ? Math.max(1, Math.floor(n)) : 10;
  }
  function hashSeed(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function() {
      a = a + 1831565813 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function shuffleWithSeed(list, seedStr) {
    const rng = mulberry32(hashSeed(seedStr));
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
  function planKey(state2) {
    const s2 = state2.settings;
    return [s2.dailyNew, s2.dailyNewUnlimited, s2.dailyReview, s2.dailyReviewUnlimited, s2.groupSize].join("|");
  }
  function resumeDay(state2, now) {
    const day = ensureToday(state2, now);
    return day.planKey === planKey(state2) ? day : rebuildQueue(state2, now);
  }
  function rebuildQueue(state2, now, earlyIds = null) {
    const today = ensureToday(state2, now);
    const deckWords = activeDeckWords(state2);
    const deckWordIds = new Set(deckWords.map((w) => w.id));
    const studied = new Set(today.studied);
    const limNew = limitOf(state2.settings.dailyNew, state2.settings.dailyNewUnlimited);
    const limReview = limitOf(state2.settings.dailyReview, state2.settings.dailyReviewUnlimited);
    const remainNew = Math.max(0, (limNew === LIMIT_UNLIMITED ? Infinity : limNew) - today.doneNew);
    const remainReview = Math.max(0, (limReview === LIMIT_UNLIMITED ? Infinity : limReview) - today.doneReview);
    undoLog.delete(today);
    today.planKey = planKey(state2);
    today.summaryGroup = null;
    const pending = today.queue.filter((it) => it && (it.retry || it.added) && !it.done && deckWordIds.has(it.wordId));
    const pendingRetries = pending.filter((it) => it.retry);
    const added = pending.filter((it) => it.added && !it.retry);
    const addedReviews = added.filter((it) => it.counted && it.type === "review").length;
    const addedNew = added.filter((it) => it.counted && it.type === "new").length;
    if (!deckWords.length) {
      today.queue = [];
      today.totalReview = today.doneReview;
      today.totalNew = today.doneNew;
      return today;
    }
    const reserved = new Set(pending.map((it) => it.wordId));
    const reviewCandidates = deckWords.filter((w) => {
      if (studied.has(w.id) || reserved.has(w.id)) return false;
      const p = state2.progress[w.id];
      if (!p || !p.answered || p.graduated) return false;
      return p.due != null && (p.due <= now || Boolean(earlyIds && earlyIds.has(w.id)));
    });
    const reviewLimit = remainReview === LIMIT_UNLIMITED ? reviewCandidates.length : Math.min(reviewCandidates.length, Math.max(0, remainReview - addedReviews));
    let reviewSelected;
    if (reviewLimit <= 0) {
      reviewSelected = [];
    } else {
      const recentFirst = reviewCandidates.slice().sort((a, b) => {
        const pa = state2.progress[a.id] || {};
        const pb = state2.progress[b.id] || {};
        return (pb.lastReviewAt || 0) - (pa.lastReviewAt || 0) || (pa.due || 0) - (pb.due || 0);
      });
      if (reviewLimit >= reviewCandidates.length) {
        reviewSelected = recentFirst;
      } else {
        const earliestFirst = reviewCandidates.slice().sort((a, b) => {
          const pa = state2.progress[a.id] || {};
          const pb = state2.progress[b.id] || {};
          return (pa.lastReviewAt || 0) - (pb.lastReviewAt || 0) || (pa.due || 0) - (pb.due || 0);
        });
        const reserve = reviewLimit === 1 ? 1 : Math.min(Math.max(1, Math.floor(reviewLimit / 4)), reviewLimit - 1);
        const chosen = [];
        const chosenIds = /* @__PURE__ */ new Set();
        for (const w of recentFirst) {
          if (chosen.length >= reviewLimit - reserve) break;
          chosen.push(w);
          chosenIds.add(w.id);
        }
        for (const w of earliestFirst) {
          if (chosen.length >= reviewLimit) break;
          if (chosenIds.has(w.id)) continue;
          chosen.push(w);
          chosenIds.add(w.id);
        }
        for (const w of recentFirst) {
          if (chosen.length >= reviewLimit) break;
          if (chosenIds.has(w.id)) continue;
          chosen.push(w);
          chosenIds.add(w.id);
        }
        reviewSelected = chosen;
      }
    }
    const reviewItems = reviewSelected.map((w) => {
      const p = state2.progress[w.id];
      const early = Boolean(earlyIds && earlyIds.has(w.id) && p && p.due != null && p.due > now);
      return makeItem(today, {
        wordId: w.id,
        type: "review",
        counted: true,
        early,
        dueAt: !early && p && p.due != null && p.due > now ? p.due : null
      });
    });
    const newCandidates = deckWords.filter((w) => {
      if (studied.has(w.id) || reserved.has(w.id)) return false;
      const p = state2.progress[w.id];
      return !p || !p.answered;
    });
    const newOrdered = shuffleWithSeed(
      newCandidates,
      `${today.date}|${state2.settings.activeDeckId || ""}|new`
    );
    const newItems = newOrdered.slice(0, remainNew === LIMIT_UNLIMITED ? newOrdered.length : Math.max(0, remainNew - addedNew)).map((w) => makeItem(today, { wordId: w.id, type: "new", counted: true, dueAt: null }));
    const groupSize = groupSizeOf(state2);
    let groupIdx = 0;
    let inGroup = 0;
    const assignGroup = (it) => {
      if (inGroup >= groupSize) {
        groupIdx += 1;
        inGroup = 0;
      }
      it.group = groupIdx;
      inGroup += 1;
    };
    added.forEach(assignGroup);
    reviewItems.forEach(assignGroup);
    newItems.forEach(assignGroup);
    const lastGroup = Math.max(0, groupIdx);
    for (const it of pendingRetries) {
      if (it.verify) continue;
      it.dueAt = null;
      it.group = Number.isFinite(it.group) ? Math.min(Math.max(0, it.group), lastGroup) : lastGroup;
    }
    today.queue = [...added, ...reviewItems, ...newItems, ...pendingRetries];
    today.totalReview = today.doneReview + addedReviews + reviewItems.length;
    today.totalNew = today.doneNew + addedNew + newItems.length;
    today.summaryGroup = null;
    return today;
  }
  function pickNextItem(today, now, currentQid = null) {
    if (!today) return null;
    let best = null;
    let bestGroup = Infinity;
    let bestIdx = Infinity;
    today.queue.forEach((it, idx) => {
      if (!it || it.done) return;
      if (it.dueAt != null && it.dueAt > now) return;
      const g = it.qid === currentQid ? -2 : it.verify ? -1 : Number.isFinite(it.group) ? it.group : 0;
      if (g < bestGroup || g === bestGroup && idx < bestIdx) {
        best = it;
        bestGroup = g;
        bestIdx = idx;
      }
    });
    return best;
  }
  function groupComplete(today, group) {
    if (!today) return true;
    return !today.queue.some((it) => it && !it.done && it.group === group);
  }
  function pendingItems(today) {
    if (!today) return [];
    return today.queue.filter((it) => it && !it.done);
  }
  function nextRetryAt(today) {
    let min = null;
    for (const it of pendingItems(today)) {
      if (it.dueAt != null && it.dueAt > 0) {
        if (min == null || it.dueAt < min) min = it.dueAt;
      }
    }
    return min;
  }
  function advanceStudyDay(state2, now) {
    const stats = state2.stats;
    const ds = dayStr(now);
    if (stats.lastStudyDate !== ds) {
      const yesterday = dayStr(startOfDay(now) - DAY_MS);
      stats.streakDays = stats.lastStudyDate === yesterday ? (stats.streakDays || 0) + 1 : 1;
      stats.lastStudyDate = ds;
    }
    if (!stats.streakDays) stats.streakDays = 1;
  }
  function markStudy(state2) {
    advanceStudyDay(state2, Date.now());
  }
  function snapshotToday(state2, today, wordId) {
    if (wordId) {
      if (!today.progressBefore || typeof today.progressBefore !== "object") today.progressBefore = {};
      if (!Object.prototype.hasOwnProperty.call(today.progressBefore, wordId)) {
        const prev = state2.progress[wordId];
        today.progressBefore[wordId] = prev && typeof prev === "object" ? JSON.parse(JSON.stringify(prev)) : null;
      }
    }
    if (!today.statsBefore) {
      const first = state2.otherDays.find((t) => t.statsBefore)?.statsBefore;
      today.statsBefore = first ? { ...first } : {
        totalAnswered: state2.stats.totalAnswered || 0,
        streakDays: state2.stats.streakDays || 0,
        lastStudyDate: state2.stats.lastStudyDate || null
      };
    }
  }
  var undoLog = /* @__PURE__ */ new WeakMap();
  function canUndo(state2) {
    const t = state2.today;
    const log = undoLog.get(t);
    return !!log && log.queue === t.queue && log.deck === state2.settings.activeDeckId;
  }
  function undoAnswer(state2, now) {
    const t = state2.today;
    if (!canUndo(state2) || t.date !== dayStr(now)) return false;
    const log = undoLog.get(t);
    const id = log.item.wordId;
    t.queue.length = log.length;
    t.queue[log.index] = log.item;
    t.studied.length = log.studied;
    Object.assign(t, log.counters);
    if (!log.hadSnapshot) delete t.progressBefore[id];
    if (log.progress) state2.progress[id] = log.progress;
    else delete state2.progress[id];
    state2.stats = log.stats;
    undoLog.delete(t);
    return true;
  }
  function answerCard(state2, qid, action, now) {
    const today = ensureToday(state2, now);
    const item = today.queue.find((it) => it && it.qid === qid && !it.done);
    if (!item) return { ok: false, error: "卡片已处理或不存在" };
    if (!["know", "unknown", "easy"].includes(action)) return { ok: false, error: "未知操作" };
    const word = state2.words.find((w) => w.id === item.wordId);
    if (!word || item.dueAt != null && item.dueAt > now) return { ok: false, error: "暂不可作答" };
    const { seq, doneNew, doneReview, totalNew, totalReview, summaryGroup, statsBefore } = today;
    undoLog.set(today, {
      deck: state2.settings.activeDeckId,
      queue: today.queue,
      length: today.queue.length,
      index: today.queue.indexOf(item),
      item: { ...item },
      studied: today.studied.length,
      counters: { seq, doneNew, doneReview, totalNew, totalReview, summaryGroup, statsBefore, answers: today.answers },
      hadSnapshot: Object.prototype.hasOwnProperty.call(today.progressBefore, word.id),
      progress: state2.progress[word.id],
      stats: { ...state2.stats }
    });
    item.done = true;
    item.doneAt = now;
    if (item.counted && !item.retry) {
      if (item.type === "new") {
        today.doneNew += 1;
        today.totalNew = Math.max(today.totalNew, today.doneNew);
      } else {
        today.doneReview += 1;
        today.totalReview = Math.max(today.totalReview, today.doneReview);
      }
    }
    if (item.counted && !today.studied.includes(item.wordId)) today.studied.push(item.wordId);
    if (!item.counted && !item.retry) {
      if (item.added && action === "unknown") {
        today.queue.push(makeItem(today, item));
      }
      return { ok: true, item, word, progress: state2.progress[item.wordId] || null, retryAt: null };
    }
    today.answers++;
    if (item.early && action !== "unknown") {
      snapshotToday(state2, today, word.id);
      const prev = state2.progress[word.id];
      const progress2 = { ...prev, answered: (prev.answered || 0) + 1 };
      state2.progress[word.id] = progress2;
      state2.stats.totalAnswered++;
      markStudy(state2);
      return { ok: true, item, word, progress: progress2, retryAt: null };
    }
    let progress = null;
    let retryAt = null;
    if (word) {
      snapshotToday(state2, today, item.wordId);
      const prev = state2.progress[item.wordId];
      if (item.verify && action !== "unknown") {
        progress = { ...prev, answered: prev.answered + 1, lastReviewAt: now };
      } else if (item.retry && !item.verify && action === "unknown" && prev) {
        progress = { ...prev, answered: prev.answered + 1, lastReviewAt: now, due: now + MIN_RETRY_MS };
      } else {
        progress = applyAnswer(prev, item.retry && action === "easy" ? "know" : action, now);
      }
      if (item.counted && !item.retry && !item.early && prev?.recall?.date !== today.date) {
        const last = prev?.recall;
        const correct = action !== "unknown";
        const kind = item.type === "new" ? "new" : "review";
        const category = last?.[kind];
        progress.recall = {
          ...last,
          date: today.date,
          correct,
          kind,
          [kind]: {
            attempts: (category?.attempts || 0) + 1,
            hits: (category?.hits || 0) + Number(correct)
          },
          attempts: (last?.attempts || 0) + 1,
          hits: (last?.hits || 0) + Number(correct),
          forgotten: (last?.forgotten || 0) + Number(!correct && item.type === "review")
        };
      }
      state2.progress[item.wordId] = progress;
      state2.stats.totalAnswered = (state2.stats.totalAnswered || 0) + 1;
      markStudy(state2);
      if (action === "unknown") {
        const retry = makeItem(today, {
          wordId: item.wordId,
          type: "review",
          retry: true,
          counted: false,
          dueAt: null,
          group: item.group
        });
        today.queue.push(retry);
      } else if (item.retry && !item.verify && dayStr(now + MIN_RETRY_MS) === today.date) {
        retryAt = now + MIN_RETRY_MS;
        today.queue.push(makeItem(today, {
          wordId: item.wordId,
          type: "review",
          retry: true,
          verify: true,
          counted: false,
          dueAt: retryAt,
          group: Number.MAX_SAFE_INTEGER
        }));
      }
    }
    return { ok: true, item, word, progress, retryAt };
  }
  function dropPendingRetries(state2, now) {
    const today = ensureToday(state2, now);
    undoLog.delete(today);
    for (const it of today.queue) {
      if (it && !it.done && it.retry) {
        it.done = true;
        it.doneAt = now;
        it.dropped = true;
      }
    }
  }
  function advanceReviews(state2, now) {
    const today = ensureToday(state2, now);
    const deckIds = new Set(activeDeckWords(state2).map((w) => w.id));
    const eligible = /* @__PURE__ */ new Set();
    const early = /* @__PURE__ */ new Set();
    for (const w of state2.words) {
      if (!deckIds.has(w.id)) continue;
      const p = state2.progress[w.id];
      if (!p || !p.answered || p.graduated) continue;
      eligible.add(w.id);
      if (p.due == null || p.due > now) early.add(w.id);
    }
    if (!eligible.size) return 0;
    today.studied = today.studied.filter((id) => !eligible.has(id));
    rebuildQueue(state2, now, early);
    return eligible.size;
  }
  function resetToday(state2, now) {
    state2.today = freshToday(dayStr(now));
    return rebuildQueue(state2, now);
  }
  function restartToday(state2, now) {
    const today = ensureToday(state2, now);
    const before = today.progressBefore && typeof today.progressBefore === "object" ? today.progressBefore : {};
    for (const [wordId, prev] of Object.entries(before)) {
      if (!state2.words.some((w) => w.id === wordId)) continue;
      if (prev && typeof prev === "object") state2.progress[wordId] = { ...prev };
      else delete state2.progress[wordId];
    }
    removeDayAnswers(state2, today, today.answers);
    state2.today = freshToday(dayStr(now));
    return rebuildQueue(state2, now);
  }
  function restartAllProgress(state2, now) {
    state2.progress = {};
    state2.otherDays = [];
    state2.stats = { totalAnswered: 0, streakDays: 0, lastStudyDate: null };
    state2.today = freshToday(dayStr(now));
    return rebuildQueue(state2, now);
  }
  function restartDeckProgress(state2, deckId, now) {
    const deck = state2.decks.find((d) => d.id === deckId);
    if (!deck) return { ok: false, error: "词库不存在" };
    const ids = new Set(state2.words.filter((w) => w.deckId === deckId).map((w) => w.id));
    let removedAnswered = 0;
    for (const id of ids) {
      const p = state2.progress[id];
      if (p && typeof p === "object") {
        removedAnswered += Number.isFinite(p.answered) ? Math.max(0, p.answered) : 0;
      }
      delete state2.progress[id];
    }
    const today = ensureToday(state2, now);
    const day = today.deckId === deckId ? today : state2.otherDays.find((t) => t.deckId === deckId);
    removeDayAnswers(state2, day, removedAnswered);
    state2.otherDays = state2.otherDays.filter((t) => t.deckId !== deckId);
    if (today.deckId === deckId) resetToday(state2, now);
    return { ok: true, deck, words: ids.size };
  }
  function removeDayAnswers(state2, day, count) {
    const remaining = Math.max(0, state2.stats.totalAnswered - count);
    if (day?.statsBefore && ![state2.today, ...state2.otherDays].some((t) => t !== day && t.answers)) {
      state2.stats = { ...day.statsBefore };
    }
    state2.stats.totalAnswered = remaining;
  }
  function addSeconds(state2, now, seconds) {
    const today = ensureToday(state2, now);
    today.seconds = Math.max(0, (today.seconds || 0) + seconds);
  }
  function deckStatusCounts(state2, deckId) {
    const words = state2.words.filter((w) => w.deckId === deckId);
    const res = { total: words.length, new: 0, learning: 0, mastered: 0, easy: 0 };
    for (const w of words) {
      res[wordStatus(state2.progress[w.id])] += 1;
      if (state2.progress[w.id] && state2.progress[w.id].easy) res.easy += 1;
    }
    return res;
  }
  function forecast7(state2, now) {
    const words = activeDeckWords(state2);
    const base = startOfDay(now);
    const result2 = [];
    for (let i = 0; i < 7; i++) {
      const dayStart = base + i * DAY_MS;
      const from = i === 0 ? -Infinity : dayStart;
      const to = i === 0 ? endOfDay(now) : dayStart + DAY_MS - 1;
      let count = 0;
      for (const w of words) {
        const p = state2.progress[w.id];
        if (!p || !p.answered || p.graduated || p.due == null) continue;
        if (p.due >= from && p.due <= to) count += 1;
      }
      result2.push({
        offset: i,
        start: dayStart,
        label: i === 0 ? "今天" : i === 1 ? "明天" : `${new Date(dayStart).getMonth() + 1}/${new Date(dayStart).getDate()}`,
        count
      });
    }
    return result2;
  }
  function nextStudyGroup(state2, now) {
    const today = state2.today;
    const excluded = new Set(today.studied);
    const waiting = new Set(pendingItems(today).map((it) => it.wordId));
    const reviews = [], fresh = [], practice = [];
    for (const word of activeDeckWords(state2)) {
      if (waiting.has(word.id)) continue;
      const p = state2.progress[word.id];
      if (p?.answered) practice.push(word.id);
      if (excluded.has(word.id)) continue;
      if (!p?.answered) fresh.push(word.id);
      else if (!p.graduated && p.due != null && p.due <= now) reviews.push(word.id);
    }
    const size = groupSizeOf(state2);
    const seed = today.date + "|" + state2.settings.activeDeckId + "|" + today.seq;
    reviews.sort((a, b) => state2.progress[a].due - state2.progress[b].due);
    const result2 = reviews.slice(0, size).map((wordId) => ({ wordId, type: "review", counted: true }));
    if (result2.length < size) {
      for (const wordId of shuffleWithSeed(fresh, seed).slice(0, size - result2.length)) {
        result2.push({ wordId, type: "new", counted: true });
      }
    }
    if (result2.length) return result2;
    return shuffleWithSeed(practice, seed).slice(0, size).map((wordId) => ({ wordId, type: "review", counted: false }));
  }
  function continueStudy(state2, now) {
    if (state2.today?.date !== dayStr(now)) {
      rebuildQueue(state2, now);
      return false;
    }
    const today = state2.today;
    if (pickNextItem(today, now) || today.summaryGroup != null) return false;
    const group = nextStudyGroup(state2, now);
    if (!group.length) return false;
    undoLog.delete(today);
    const waiting = pendingItems(today);
    today.queue = group.map((item) => makeItem(today, { ...item, added: true })).concat(waiting);
    today.totalReview = today.doneReview + group.filter((it) => it.counted && it.type === "review").length;
    today.totalNew = today.doneNew + group.filter((it) => it.type === "new").length;
    return true;
  }
  function recallStats(state2, now) {
    const date = dayStr(now);
    const today = { hits: 0, attempts: 0 };
    const total = { hits: 0, attempts: 0 };
    const split = () => ({ today: { hits: 0, attempts: 0 }, total: { hits: 0, attempts: 0 } });
    const categories = { new: split(), review: split() };
    const frequent = [];
    for (const word of activeDeckWords(state2)) {
      const recall = state2.progress[word.id]?.recall;
      if (!recall) continue;
      total.hits += recall.hits;
      total.attempts += recall.attempts;
      if (recall.date === date) {
        today.attempts++;
        today.hits += Number(recall.correct);
      }
      for (const kind of ["new", "review"]) {
        const category = categories[kind];
        category.total.attempts += recall[kind]?.attempts || 0;
        category.total.hits += recall[kind]?.hits || 0;
        if (recall.date === date && recall.kind === kind) {
          category.today.attempts++;
          category.today.hits += Number(recall.correct);
        }
      }
      if (recall.forgotten >= 2) frequent.push({ word, days: recall.forgotten });
    }
    frequent.sort((a, b) => b.days - a.days || a.word.word.localeCompare(b.word.word));
    return { today, total, frequent, categories };
  }
  function startDrill(state2, now) {
    const day = ensureToday(state2, now);
    if (day.drill?.ids.length) return true;
    const ids = recallStats(state2, now).frequent.map(({ word }) => word.id);
    if (!ids.length) return false;
    day.drill = { ids, total: ids.length };
    return true;
  }
  function answerDrill(state2, id, correct, now) {
    const day = state2.today;
    if (day?.date !== dayStr(now) || day.deckId !== state2.settings.activeDeckId || day.drill?.ids[0] !== id || !id) return false;
    const ids = day.drill.ids.slice(1);
    if (!correct) ids.push(id);
    day.drill = ids.length ? { ...day.drill, ids } : null;
    return true;
  }

  // src/example-zh.json
  var example_zh_default = {
    "'B' is the second letter of the alphabet.": "b是字母表的第二个字母。",
    "'How wonderful!' she trilled.": "“太妙了！”她高兴地喊道。",
    "'I disagree,' said Polly stoutly.": "“我不同意。”波利拒不妥协地说。",
    "'I want my ma,' sobbed the little girl.": "小女孩抽泣着说：“我要妈妈。”",
    "'Let's play make-believe,' said Sam.": "萨姆说：“咱们来玩假装的游戏吧。”",
    "'No,' he said with a grin.": "“不。”他咧嘴笑了笑说。",
    "'Tough' and 'through' don't rhyme.": "tough和through不押韵。",
    "'You are clever,' she gushed.": "“你好聪明。”她夸张地称赞说。",
    "'You're crazy!' she laughed.": "“你疯啦！”她哈哈大笑起来。",
    '"After the twentieth try," Wendy reminded him.': "“已经尝试了二十次。”温迪提醒他。",
    '"Cherish her," I said.': "“珍惜她。”我说。",
    '"Don\'t preach at me," he shouted.': "“不要对我说教，”他喊道。",
    '"Emotions are thus not just mental or physical, but a bridge between them," she said.': "“因此情绪并不只是精神或身体方面的，而是沟通身心之间的一座桥梁。”她说道。",
    "\"Fame's a bitch,\" Pitt once told an interviewer, and it's not hard to understand why.": "“名气是件讨厌的事。”布莱德·彼特曾经这样告诉一位采访者，而这并不难理解。",
    '"Four hundred seventy-five dollars," the saleslady said, looking at the price tag.': "女售货员看着价签说：“四百七十五美元。”",
    '"Good night, then," she said abruptly.': "“那么，晚安”，她唐突地说道。",
    '"I blame the judges," quoth he.': "“我责怪这些法官们，”他说。",
    '"I\'m a lucky man, undeservedly lucky," he said humbly.': "“我是个幸运的人，不该这么幸运，”他谦虚地说。",
    "\"I'm Mrs. Medlock's servant,\" she said stoutly.": "“我是梅德洛克太太的仆人。”她坚定地说。",
    '"I\'m not pregnant," she said snappishly.': "她没好气地说：“我没有怀孕。”",
    '"Listen," said the robber maiden to Gerda.': "“听着。”强盗少女对格尔达说。",
    '"Nothing," Rosie said in an absent way.': "“没什么，”罗茜心不在焉地说。",
    '"Now my extroverted behaviour is spontaneous," he says.': "“现在我的外向行为是自发的。”他说。",
    '"Perhaps—perhaps I am bloated and feverish," said Colin, assuming a discouraging air of gloom.': "“也许——也许我是虚胖，有点发烧。”柯林说，装出一副沮丧、忧郁的样子。",
    '"Please understand this," she began, a tremble in her voice.': "“请理解这个”，她开始用颤抖的声音说道。",
    '"Pride in craft, it is alive in the immigrant world," she says.': "“对手艺的骄傲，在移民的世界里依然存在。”她说。",
    '"Proud and insolent youth," said Hook, "prepare to meet thy doom."': "“傲慢无礼的年轻人，”胡克说，“准备迎接你的厄运吧。”",
    '"Speak up, good lad, and fear nothing," said the King.': "“说出来，好孩子，别害怕。”国王说。",
    '"Their main defense is basically hanging on the tree, looking like a twig," Brock said, "it will even sway in the wind."': "布洛克说：“它们的主要自卫手段是装成树枝挂在树上，有时甚至还能随风摇摆。”",
    '"This was an impromptu affair," explained the Rat.': "“这是一件即兴的事。”水鼠解释说。",
    '"Under reasonable conditions today, you might get 1,800 cars per lane per hour throughput," he added.': "他补充道：“在当今合理的交通条件下，每条车道每小时的车辆通行量可能会达到1800辆汽车。”",
    '"We shall creep out quietly into the butler\'s pantry—" cried the Mole.': "“我们要悄悄爬出来，溜到备膳室去——”鼹鼠莫尔叫道。",
    '"We were speaking of a hypothetical case," I reminded him frostily.': "“我们在讨论一个假设的情况。”我冷淡地提醒他。",
    '"We\'re going northeast," Paula told them, before they started.': "“我们将朝东北方向走，”葆拉在他们出发前告诉他们。",
    '"Welcome back," she beamed.': "“欢迎回来，”她笑容满面地说。",
    '"While we teach, we learn," said Roman philosopher Seneca.': "“我们在教书的同时也在学习。”罗马哲学家塞内加说。",
    "15 is an awkward age.": "15岁是个尴尬的年纪。",
    "50 five-acre parcels have already been sold.": "五英亩一块的土地已经售出50块。",
    "90-watt AC adapter and powercord.": "90瓦交流适配器及电源线",
    "A 10% deposit is payable in advance.": "须预付10%的押金。",
    "A baby's need for food can vary from day to day.": "婴儿对食物的需求天天都在变化。",
    "A back injury forced her to withdraw from Wimbledon.": "一处背伤迫使她退出了温布尔登网球赛。",
    "A balanced diet can provide enough nutrition for your body.": "均衡饮食能够给身体提供足够的营养。",
    "A balloon suddenly went bang.": "一只气球突然砰地一声爆了。",
    "A bank loan helped to set him up in business.": "他靠一笔银行贷款做起了生意。",
    "A baseball mitt and ball rested on top of the bureau.": "衣柜顶上摆着棒球手套和棒球。",
    "A basic sense of rhythm and pitch is essential in a music teacher.": "基本的韵律感和音高感是音乐教师的必备素质。",
    "A bath can relax tense muscles.": "泡个澡能放松紧绷的肌肉。",
    "A bell tinkled as the door opened.": "房门一开，铃声丁零响了。",
    "A big or steady serving of sarcasm will overwhelm the emotional flavor of any conversation and can taste very bitter to its recipient.": "大量或持续的讽刺会淹没任何谈话的情感色调，而且会让接受者尝到苦涩的滋味。",
    "A bit more effort, I think, and you will settle the problem.": "我觉得你再努力一点就可以解决问题。",
    "A BMI greater than 30 is considered obese.": "体重指数超过30则被认为是肥胖。",
    "A brain scan last Friday finally set his mind at rest.": "上周五进行的一次脑部扫描终于让他安心了。",
    "A brain scan revealed the blood clot.": "脑部扫描检查发现了那个血块。",
    "A branch whipped across the car window.": "一条树枝突然划过车窗。",
    "A brand store has become famous for its distinctive scent.": "这家名牌商店因其独特的香味而出名。",
    "A brick crashed through the window.": "砖块哗啦一声砸入了窗户。",
    "A brief dip into history serves to confirm this view.": "随便翻阅一下历史就足以证实这种观点。",
    "A bullet had grazed his arm.": "一颗子弹擦过他的胳膊。",
    "A bumper wheat harvest is anticipated [expected] this year.": "今年小麦可望获得丰收。",
    "A bus shuttles passengers back and forth from the station to the terminal.": "一辆公共汽车在火车站和公共汽车终点站之间往返运送旅客。",
    "A bystander named John Roulstone wrote a poem about the event, then, at some point, Hale herself seems to have helped write it.": "一个名叫约翰·罗尔斯登的旁观者就此事写了首诗，然后在某个时间，赫尔自己似乎也帮助完成该作品的创作。",
    "A car ran into a telegraph pole.": "汽车撞上了电线杆子。",
    "A child learns to talk by imitation.": "小孩子通过模仿学会说话。",
    "A clean cyberspace will paint our lives more colorfully.": "一个文明的网络空间将使我们的生活更加丰富多彩。",
    "A cold shiver ran down her spine.": "她打了一个寒颤。",
    "A combination of talent, hard work and good looks have taken her to the top.": "天赋、勤奋和美貌的组合使她成了佼佼者。",
    "A common thread runs through these discussions.": "这些讨论都贯穿着一条共同的主线。",
    "A compass needle points north.": "罗盘指针指向北方。",
    "A cool breeze made the heat bearable.": "一阵凉爽的微风使得炎热可以忍受。",
    "A country's principal resource is its brainpower.": "一个国家最重要的资源是其人才库。",
    "A crisis brings out the best in her.": "危机促使她表现出她最好的一面。",
    "A crystal chandelier lit the room.": "一盏水晶吊灯照亮了房间。",
    "A cube has six sides.": "立方体有六面。",
    "A cup of tea? There's nothing I'd like better!": "一杯茶？那最好不过了！",
    "A Defense Department spokesman briefed reporters.": "一位国防部发言人向记者们介绍了情况。",
    "A developing and progressing China does not pose a threat to any country.": "中国的发展与进步，不会对任何国家构成威胁。",
    "A diagram of the new road layout was superimposed on a map of the city.": "新公路的规划示意图被叠映在该城市的地图上。",
    "A dime is a tenth of a dollar.": "一角银币是十分之一美元。",
    "A disembodied voice sounded from the back of the cabin.": "从船舱后传来声音，却看不到说话的人。",
    "A drop in interest rates gave a welcome fillip to the housing market.": "降低利率给房屋市场带来利好刺激。",
    "A fall in unemployment will help to restore consumer confidence.": "失业人数的下降会有助于恢复消费者的信心。",
    "A few brief comments are sufficient for present purposes.": "就当前而言，几句简短的话已经足够了。",
    "A full schedule is a good schedule.": "一个充实的时间表才是一份好的时间表。",
    "A girl is helping poor kids out of hunger.": "一个女孩正在帮助贫穷的孩子摆脱饥饿。",
    "A good mechanic is worth his weight in gold.": "一位优秀的技工是不可多得的。",
    "A good teacher encourages independence of thought.": "好的教师鼓励独立思考。",
    "A government spokesperson made a statement to the press.": "政府发言人向新闻界发表了一份声明。",
    "A great cheer went up from the crowd.": "观众爆发出一阵热烈的欢呼声。",
    'A group of artists founded a commune in southern Colorado called "Drop City".': "一群艺术家在科罗拉多南部建立了名为“堕落城市”的公社。",
    "A group of swans floated by.": "一群天鹅缓缓游过。",
    "A handful of people can recall almost every day of their lives in enormous detail—and after years of research, neuroscientists are finally beginning to understand how they do it.": "少数人能详细回忆起生活中的几乎每一天——经过多年研究，神经科学家终于开始了解这些人是如何做到的。",
    "A happy parent makes for a happy child.": "幸福的家长造就幸福的孩子。",
    "A hawk hovered over the hill.": "一只鹰在小山的上空翱翔。",
    "A healthy life style can help prevent diabetes.": "健康的生活方式有助于预防糖尿病。",
    "A heartfelt apology can not only heal a damaged relationship but also make it stronger.": "一个真诚的道歉不仅能治愈一段受损的关系，而且能使之更牢固。",
    "A heated debate has enlivened recent studies of evolution.": "一场激烈的辩论使最近的进化论研究领域开始活跃起来。",
    "A high degree of accuracy is needed.": "需要高度的准确性。",
    "A huge fire was blazing in the fireplace.": "壁炉中火烧得正旺。",
    "A librarian works in a library.": "图书馆管理员在图书馆里工作。",
    "A life of continuous exploration is a life worth living.": "不断探索的人生才是有价值的人生。",
    "A light breeze was blowing.": "轻风习习。",
    "A little body often harbours a great soul.": "伟大的灵魂常寓于矮小的身躯。",
    "A little of what you fancy does you good.": "来一点你喜欢的东西对你是有好处的。",
    "A loft conversion can add considerably to the value of a house.": "阁楼改建能大大增加房屋价值。",
    "A lot of work remained, but Champollion had cracked the code.": "还有很多工作要做，但商博良已经成功破解了密码。",
    "A loud bang made me jump.": "砰的一声巨响吓我一跳。",
    "A major new talent has burst onto the literary scene.": "文坛突然冒出一位重要的新秀。",
    "A man came to read the gas meter.": "有位男子来查过煤气表。",
    "A mature cow has horns.": "成年母牛头上长有角。",
    "A microwave is a good investment.": "微波炉值得买。",
    "A milky mist filled the valley.": "乳白色的薄雾弥漫了山谷。",
    "A momentary hush; the orchestra leader varies his rhythm obligingly for her, and there is a burst of chatter as the erroneous news goes around that she is Gilda Gray's understudy from the Follies.": "短暂的安静；乐队指挥亲切地为她变换节奏，当她是吉尔达·格雷在《愚蠢》里的替补演员的错误消息传开时，大家议论纷纷。",
    "A monarchist party is running in the forthcoming elections.": "一个主张君主政体的政党要参加即将来临的大选。",
    "A native or inhabitant of Honduras.": "洪都拉斯的本地人或居民。",
    "A new constitution was promulgated last month.": "上个月颁布了一部新宪法。",
    "A new filter can save on energy bills.": "一个新的过滤器能节省能源开支。",
    "A new report suggests that chewing gum may be a health hazard.": "一份新的报告指出，嚼口香糖可能给健康带来危害。",
    "A new technological age had dawned.": "新技术时代已经开始。",
    "A nice scented sachet is not just an ornament, but more of something that contains cultural and historical richness.": "一个漂亮的香囊不仅是装饰品，还含有丰富的文化和历史内涵。",
    "A painter may exaggerate or distort shapes and forms.": "画家可能会夸大或扭曲形状与形式。",
    "A piano tinkled gently in the background.": "背景是悠扬的钢琴声。",
    "A plane with Danish markings was over-flying his vessel.": "一架带有丹麦标志的飞机正从他的轮船上空飞过。",
    "A positive attitude helps you learn faster.": "积极的态度能帮你学得更快。",
    "A powerful human drama was unfolding before our eyes.": "一个极富人情味的戏剧性事件在我们的眼前上演了。",
    "A prince turns into a frog in this cartoon fairytale.": "在这部卡通童话片里，一位王子变成了一只青蛙。",
    "A quick stir will mix them thoroughly.": "快速搅拌会使它们完全混合。",
    "A reporter interviewed the combat hero.": "记者访问了这位战斗英雄。",
    "A roar of approval resounded through the legislature.": "一片赞成声在议会中回响。",
    "A robin was pecking at crumbs on the ground.": "一只知更鸟在地上啄食面包渣。",
    "A robot learned to ride a bike.": "一个机器人学会了骑自行车。",
    "A safer alternative is exercise, such as taking a long walk.": "更安全的选择是锻炼，比如散步。",
    "A seed only needs one cubic centimeter of soil to grow.": "一颗种子只需要一立方厘米的土壤就能生长。",
    "A single mosquito can infect a large number of people.": "一只蚊子就能传染很多人。",
    "A small brown fawn hopped across the trail in front of them.": "一只小棕鹿在他们面前蹦跳着穿过了小路。",
    "A smile brightened her face.": "她的脸上露出了灿烂的笑容。",
    "A special bond unites our two countries.": "一种特殊的纽带把我们两国联结起来。",
    "A spokeswoman for the government denied the rumours.": "一位政府女发言人否认了那些传言。",
    "A stack of files awaited me on my desk.": "我桌上有一堆文件正待我去处理。",
    "A stray dog came up to him.": "一只走失的狗来到他跟前。",
    "A T-shirt can be an excellent medium for getting your message across.": "T恤衫可以成为一种极好的表达信息的媒介。",
    "A team from the UK were the first to successfully clone an animal.": "英国的一个小组率先克隆动物成功。",
    "A tear rolled down his face.": "一滴眼泪沿他的面颊流下来。",
    "A thin curl of smoke rose from a rusty stove.": "一缕薄薄的青烟从生锈的炉子里冉冉升起。",
    "A truck tore past the gates.": "卡车从大门前疾驰而过。",
    'A true "diet" is not an excursion.': "真正的“节食”不是一次短途旅行。",
    "A villager was searching for his lost cash.": "一位村民正在寻找他丢失的现金。",
    "A waiter offered him the menu.": "一个侍者给他送上了菜单。",
    "A washing machine that can tell you when your laundry is done via a smartphone app.": "洗衣机可以通过智能手机应用程序告诉您衣服何时洗完。",
    "A whale was found washed up on the shore.": "一头鲸被发现冲到了岸上。",
    "A wolf in sheep's clothing.": "披着羊皮的狼。",
    "A writer spends many hours going over and over a scene—changing a phrase here, a word there.": "作家花许多个小时反复润色一个场景—这儿改个短语，那儿改个单词。",
    "About 480 varieties of trees may be found in just one hectare of rainforest.": "一公顷的雨林里可能就有约480种树木。",
    "About a century later, science finally attached a zoological name to the Kraken.": "大约又经过了一个世纪，科学终于对这种动物加上了一个动物学上的名称—“挪威海怪”。",
    'According to Gumbley, there\'s a "you-first mentality".': "据 Gumbley 所说，存在一种“您先请的心态”。",
    "According to some professionals, deprivation of young children's playtime will do harm not only to children themselves but to the country and the world.": "一些专业人士认为，剥夺儿童玩耍时间伤害的不仅是儿童本身，还会伤害到国家乃至整个世界。",
    "Accountancy just isn't sexy.": "会计工作实在乏味。",
    "Achieving gender equality in Congress is an important goal.": "在国会中实现性别平等是一个重要目标。",
    "Actually I meant to notify you beforehand.": "实际上我是想事先通知你的。",
    "Adidas is an official sponsor of the World Cup, so its logo appears on the field.": "阿迪达斯是世界杯的官方赞助商，所以，它的标志出现在赛场上。",
    "Admittedly, young people are generally more energetic than the elders, hence it is more likely for them to come up with new ideas.": "不可否认，年轻人通常比年长者更有活力，因此他们更有可能提出新的想法。",
    "Advertising revenue in the new financial year has got off to a flying start.": "广告收入在新的财政年度开端良好。",
    "After a brief rally the shares returned to $2.15.": "短暂的反弹之后，股票回到了$2.15。",
    "After days of reflection she decided to write back.": "经过几天的认真思考，她决定回信。",
    "After drawing the curtains, she lit a candle.": "拉上窗帘后，她点了一根蜡烛。",
    "After twelve days at sea, they sighted land.": "在海上航行十二天后他们看到了陆地。",
    "Again he wielded his ax.": "他再次挥动他的斧头。",
    "Again, criticism can create high levels of stress, which can lead to burnout.": "再者，批评会带来高强度的压力，进而导致职业倦怠。",
    "Age hadn't blunted his passion for adventure.": "岁月没有冲淡他的冒险激情。",
    "Agriculture is a water-intensive business, accounting for nearly 70% of global fresh water consumption.": "农业是水资源密集型产业，占全球淡水消耗的近70%。",
    "Agriculture is still important in many countries.": "农业在许多国家仍然很重要。",
    "Ahead of us lay ten days of intensive training.": "我们还要进行十天的强化训练。",
    "Aid workers at the sites are working to identify unaccompanied children and reunite them with their families.": "现场的救援人员正在努力确认无人陪伴儿童的身份，让他们和家人团聚。",
    "Aid workers helped distribute corn, milk and other staples.": "救助人员协助分发谷物、牛奶及其他必需的食物。",
    "Air pollution is a major concern for the city.": "空气污染是这座城市十分关注的问题。",
    "Alex asked me if I wanted a massage.": "亚历克斯问我是否需要一次按摩。",
    "All aboard! The ship is about to depart.": "请各位上船！船就要离开了。",
    "All delegates must wear a badge.": "所有代表都要佩戴徽章。",
    "All eyes will be on tomorrow's vote.": "明天的投票将是众目所注。",
    "All forms of the golden rule revolve around the same concept.": "所有形式的黄金法则都围绕着同一个概念。",
    "All her old bounce was back.": "她完全恢复了以往的活力。",
    "All joiners will receive a welcome pack.": "每位入会者都会收到一个迎新包。",
    "All my family enjoy skiing.": "我们全家都喜欢滑雪。",
    "All new cars take unleaded petrol.": "所有的新汽车都加无铅汽油。",
    "All new fashion starts out as a reaction against existing convention.": "所有新时尚都是从反抗现存习俗开始的。",
    'All options should begin with a "-" (hyphen).': "所有选项都应以“-”（连字符）开头。",
    "All our hopes now rest on you.": "现在所有的希望都寄托在你的身上。",
    "All right, I'll forgive you.": "好吧，我愿意原谅你。",
    "All substances, whether they are gaseous, liquid or solid, are made of atoms.": "一切物质，不论它们是气体、液体还是固体，都是由原子构成的。",
    "All that fuss over a few pounds!": "为几英镑就那么大惊小怪的！",
    "All three Internet agencies boast they've won major accounts.": "所有的三家网络代理公司都夸口说他们已赢得了大客户。",
    "Allow me to embrace you as a sign of my eternal gratitude.": "请允许我拥抱你，以表达我永远的感激之情。",
    "Almost every grandparent wants to be with his or her grandchildren and is willing to make sacrifices.": "几乎每个祖父母都想和孙辈在一起，并愿意为他们做出牺牲。",
    "Although children of Mexican immigrants do better, in terms of educational and professional attainment than their parents, UCLA sociologist Edward Telles has found that the gains don't continue.": "尽管墨西哥移民的孩子在教育和职业成就方面比他们的父母做得更好，加州大学洛杉矶分校的社会学家爱德华·特勒斯发现这种增长不会持续下去。",
    "Although it hardly seems practical to trick ourselves into eating less, the new findings do highlight the benefits of focusing on our food and avoiding TV and multitasking while eating.": "尽管欺骗自己少吃似乎不太现实，但新发现确实强调了在吃饭时专注于食物、避免看电视或干其他事情的好处。",
    "Although it is tasty, crab is very filling.": "螃蟹虽然好吃，但很容易让人饱。",
    'Although it may be less marked in other societies, the link between the sense of "self" and of "ownership" is a notable feature of childhood in Western societies.': "在其他社会中可能不那么明显，但西方社会中“自我”和“所有权”之间的联系是童年的一个显著特征。",
    "Although small, the kitchen is well designed.": "厨房虽小，但设计巧妙。",
    "America used to be a British colony.": "美国曾经是英国的殖民地。",
    "America's priority is rightly to stimulate its economy.": "美国的首要任务自然是刺激经济。",
    "Americans are still giving to charity despite hard times.": "尽管时世艰难，美国人依然在捐助慈善事业。",
    "Among other functions, this network helps to consolidate memory and understand others' emotions.": "除其他功能外，该网络有助于巩固记忆和理解他人的情绪。",
    "An aggressive person feels strong and independent.": "一个有进取心的人感觉自己强大、独立。",
    "An ambulance drove past.": "一辆救护车驶了过去。",
    "An amicable settlement was reached.": "已达成和解。",
    "An application form will be winging its way to you soon.": "申请表不久将送达你处。",
    "An eagle circled high overhead.": "一只鹰在头顶上空盘旋。",
    "An efficient bulb may lighten the load of power stations.": "节能灯可减轻发电站的负荷。",
    "An electric wheelchair has given her greater mobility.": "电动轮椅使她更便于移动了。",
    "An external auditor will verify the accounts.": "外部审计员将核实这些账目。",
    "An increase in crime could kill the golden goose of tourism.": "犯罪率的上升可能会扼杀旅游业这只产金蛋的鹅。",
    "An injured policeman was led away by colleagues.": "一位受伤的警察被同事们带走了。",
    "An iron bar stuck out at an angle.": "一根铁条成一定角度地突出来。",
    "An iron claw gripped his shoulder.": "一只铁爪抓住了他的肩膀。",
    'An old Arab proverb says, "The enemy of my enemy is my friend."': "有一句古老的阿拉伯谚语说：“我敌人的敌人是我的朋友。”",
    "An old-fashioned bell tinkled as he pushed open the door.": "当他推开这扇门时，一个老式的门铃发出叮当声。",
    "An ugly new building blocked the view from the window.": "一座难看的大楼把窗外的景物遮住了。",
    "And how is my sainted sister?": "我那大好人姐姐怎么样？",
    "And I am deeply honoured that you have given me the opportunity to address congress a second time.": "你们又一次给予机会让我能够在国会发表第二次演说，我深感荣耀。",
    "And they all lived happily ever after.": "从此以后他们都过着幸福的生活。",
    "Animals get tangled in fishing nets and drown.": "动物被缠在渔网里淹死了。",
    "Animals have instinctive communication systems.": "动物有本能的交流系统。",
    "Animals reject the runt of the litter.": "动物们排斥一窝中最弱小的幼仔。",
    "Ann's pulse quickened in alarm.": "安的脉搏因惊恐而加快了。",
    "Anne is a Lancashire lass from Longton, near Preston.": "安妮是兰开夏的一个小姑娘，来自普雷斯顿附近的朗顿。",
    "Anopheles mosquitos transmit malaria.": "疟蚊传播疟疾。",
    "Antipoverty efforts require the participation of local farmers.": "扶贫工作需要当地农民的参与。",
    "Any economist knows what to do: price water to reflect its value.": "任何经济学家都知道该怎么做：对水定价以反映其价值。",
    "Anyone can develop an eating disorder, but young women are most vulnerable.": "任何人都可能得饮食紊乱症，但是年轻女性是最易得该症的。",
    "Anyone can sew on a button, including you.": "任何人都能缝钮扣，包括你。",
    "Applause rang through the hall.": "掌声响彻整个大厅。",
    "April is the fourth month of the year.": "四月是一年中的第四个月。",
    "Are mothers and teens inevitably at loggerheads?": "母亲与青少年不可避免地会发生争执吗？",
    "Are they weeping in sorrow as they sow?": "他们是否在播种时悲伤哭泣呢？",
    "Are we insured against theft?": "我们保了盗窃险没有？",
    "Are you trying to impress them?": "你想给他们留下深刻印象吗？",
    "Arnold could detect a certain sadness in the old man's face.": "阿诺德能察觉到老人脸上的某种悲伤。",
    "Arthritis and rheumatism are prominent crippling diseases.": "关节炎和风湿病是常见致残的疾病。",
    "As a child I learned to hunt and fish.": "我孩提时代就学会了打猎和捕鱼。",
    "As a consequence, they lag behind other disciplines.": "因此，他们落后于其他学科。",
    "As a matter of fact, getting rid of a bad habit is as much an effort as forming a good one.": "事实上，摆脱坏习惯就像养成好习惯一样需要努力。",
    "As a new YouGov poll shows, Britons are surprisingly alert to class—both their own and that of others.": "舆观调查网（YouGov）的一项最新民意调查显示，英国人对阶级的敏感程度令人惊讶——无论是对自己的还是别人的。",
    "As a place to live, Oxford takes some beating.": "就居住环境而论，牛津市是个难得的好地方。",
    "As a schoolgirl, she had dreamed of becoming an actress.": "当她是一名女学生的时候，她曾梦想过成为一名女演员。",
    "As a teenager I was painfully shy.": "我十几岁的时候腼腆得很。",
    "As a youngster, she might have found it too restrictive, not creative enough.": "作为一个年轻人，她可能会发现这项活动约束太多，不够创新。",
    "As children grow older, their cognitive processes become sharper.": "随着孩子们长大，他们的认知过程也变得越来越敏锐了。",
    "As ever, the Europeans would exert more moral influence if they acted in unison.": "与以往一样，如果欧洲人行动一致的话，他们就会施加更大的道德影响力。",
    "As humans, we yearn for social connection.": "作为人类，我们渴望有社会联系。",
    "As I arrived, the shimmering skyline of domes and minarets was imprinted on my memory.": "当我到达时，穹顶和尖塔形成的泛着微光的空中轮廓线铭刻在我的记忆中。",
    "As is known to all, using clean energy plays an important role in pollution reduction.": "众所周知，使用清洁能源在减少污染方面发挥着重要作用。",
    "As the ship berthed in New York, McClintock was with the first immigration officers aboard.": "当那艘轮船停泊在纽约时，麦克林托克正和第一批上船的移民官员们在船上。",
    "As the wheel turned, the potter shaped the clay.": "随着轮子的转动，制陶工人给黏土塑形。",
    "As we age we lose muscle tissue.": "随着年纪的增大，我们会失去一些肌肉组织。",
    "Ask for a refund if the goods are faulty.": "商品如有缺陷，可要求退款。",
    "Asking for help is a sensible and mature thing to do.": "寻求帮助是一种明智并且成熟的做法。",
    "Astronomers have discovered a distant galaxy.": "天文学家们发现了一个遥远的星系。",
    "At 3:30 p.m. a bulletin was released announcing that the president was out of immediate danger.": "下午3:30发布了公告，宣布总统暂时脱离了危险。",
    "At 75, she's still ramrod straight.": "她75岁了，腰板却仍然笔直。",
    "At a single motion of his hand, the room fell silent.": "他手一挥，屋子里便安静了下来。",
    "At his belt he carried a rawhide whip.": "他腰间别着一根生牛皮制作的鞭子。",
    "At its core, education is a human-to-human interaction.": "教育的核心是人与人之间的互动。",
    "At length the carriage stopped.": "马车终于停了下来。",
    "At less than two-tenths of a millimeter long, the mite pushed the limits of the method.": "这只螨虫身长不到十分之二毫米，它突破了这种方法的极限。",
    "At rest the insect looks like a dead leaf.": "这种昆虫不动时看上去像一片枯叶。",
    "At the end of this chapter there is a select bibliography of useful books.": "本章末尾附着有用书籍的精选书目。",
    "At the moment, I am a buddy for an eleven-year-old boy Tom.": "现在，我是11岁男孩汤姆的好朋友。",
    "At the other end of the social scale was the grocer.": "处于社会阶层另一端的是杂货商。",
    "At the same time, more of this newly discovered oil is of the type that requires a greater investment to refine.": "与此同时，在这些新发现的石油中，更多是需要加大投资才能提炼的类型。",
    "At the same time, the baby boomer generation is aging and requiring health care.": "与此同时，婴儿潮一代正在老去，需要医疗保健。",
    "At the stroke of midnight on New Year's Eve, everyone cheered to welcome the new year.": "除夕午夜十二点整时，大家都欢呼着迎接新年的到来。",
    "At the time, it was one of the premier cycle-racing facilities in the world.": "那时候，它是世界上一流的自行车竞赛设施之一。",
    "At twenty he translated Euler's standard work on algebra into English.": "20岁时，他把尤勒的权威代数著作译成了英语。",
    "At your first meeting, explain simply and directly what you hope to achieve.": "第一次会面时，简明扼要、直截了当地说明你希望达到什么目标。",
    "Attendance on the course is purely voluntary.": "听这门课纯粹是自愿的。",
    "Australians are justly proud of their native wildlife.": "澳大利亚人理应为他们本土的野生动植物而自豪。",
    "Aw, she's got her mother's nose!": "哦，她的鼻子和她妈妈的一模一样！",
    "Babies have very delicate skin.": "婴儿的皮肤非常娇嫩。",
    "Back off! There's no need to yell at me.": "走开点！没必要对我大喊大叫。",
    "Ballet is the ultimate in human movement.": "芭蕾舞是人类动作的至美。",
    "Bamboo groves they harvested to sell to toy and chopstick makers shriveled and died.": "他们过去卖给玩具和筷子制造商的毛竹都枯死了。",
    "Be careful not to bump your head on the beam when you stand up.": "当心站起来时头别撞了横梁。",
    "Be careful of the nettles—they sting!": "小心给荨麻扎着—荨麻有刺！",
    "Be modest, otherwise you will lag behind.": "要谦虚，否则就要落后。",
    "Be wary of strangers who offer you a ride.": "提防那些主动让你搭车的陌生人。",
    "Beauty coming from within is more precious.": "内在美更加宝贵。",
    "Because there's a power outage.": "因为停电了啊。",
    "Bees buzzed lazily among the flowers.": "蜜蜂在花丛中懒洋洋地嗡嗡叫着。",
    "Bees gather nectar from flowers.": "蜜蜂从花朵上采集花蜜。",
    "Before Harrington knew it, she was down to her last $20,000, not enough to cover payroll.": "在哈林顿知道这件事之前，她只剩下最后的2万美元，还不够支付工资单。",
    "Before we know it, we're thankful for negative things, too.": "不知不觉中，我们也会对消极的事情心存感激。",
    "Before you buy a new appliance, talk to someone who owns one.": "购买新电器之前，先和有这个电器的人谈谈。",
    "Being a foreigner was not a handicap.": "作一名外国人并不是一个不利条件。",
    "Being a model invests her with a certain glamour.": "当模特儿似乎给她增添了一定的魅力。",
    "Being alone doesn't mean being lonely.": "独处并不意味着孤独。",
    "Being friends means being frank with each other.": "交朋友就是要坦诚相待。",
    "Bells were clanging in the tower.": "塔楼上的钟当当地敲响了。",
    "Ben Weatherstaff began to feel soothed into a sort of dream which was quite agreeable.": "本·威瑟斯塔夫开始感到平静，有一种相当惬意的，梦境般的感觉。",
    "Beneath his bluff exterior he was a sensitive man.": "他外表大大咧咧，但其实是个敏感的人。",
    "Besides, empathy can be a cure for loneliness and sadness.": "此外，共情能力可以用来治愈孤独和悲伤。",
    "Bess stabbed a slice of cucumber.": "贝斯戳起一片黄瓜。",
    "Best friends are the foundation of my life.": "良友们是我生活的基础。",
    "Better be careful of your bookish approach, comrade.": "同志，注意你的书生气！",
    "Bicycle is a cheap and environment-friendly means of transport.": "自行车是一种既便宜又环保的交通工具。",
    "Biology is my favourite subject.": "生物是我最喜欢的学科。",
    "Birds enjoy the freedom of the sky.": "鸟儿在天空中自由自在地飞翔。",
    "Blindness is a common complication of diabetes.": "失明是糖尿病常有的一种并发症。",
    "Blood had soaked through the bandage.": "血透过绷带渗了出来。",
    "Bob whipped out his notebook.": "鲍勃猛地拿出他的笔记本。",
    "Body temperature can fluctuate if you are ill.": "如果你病了，体温会波动。",
    "Books provide abundant material for readers' imagination to grow.": "书籍为提高读者的想象力提供了丰富的素材。",
    "Both countries are behaving with rare delicacy.": "两个国家都表现出难得的体谅周到。",
    "Both poets drew their inspiration from the countryside.": "两位诗人都是从乡村得到他们的灵感。",
    "Both sides agreed to a detailed plan for keeping the peace.": "双方都同意维护和平的详细方案。",
    "Both vehicles ended up in a ditch.": "两辆车都掉进了沟里。",
    "Boulding was known for his biting wit.": "博尔丁以其嘲讽式的风趣而出名。",
    "Boys and girls, believe in yourselves.": "孩子们，相信你们自己。",
    "Brain regions involved in processing discourse rapidly distinguish facts from possibilities.": "大脑中负责处理话语的区域会迅速地将事实与可能性区分开来。",
    "Brenes declined the bribe.": "布雷恩斯拒绝贿赂。",
    "Bring lunar materials back to Earth.": "把月球上的物质带回地球。",
    "British schools are now required by law to publish their exam results.": "现在英国的学校得按法律规定公布考试结果。",
    "Bronze is an alloy of copper and tin.": "青铜是一种铜锡合金。",
    "Brush the eggplant with oil, add salt and pepper, and bake till soft. Meanwhile, heat the remaining oil in a heavy pan.": "给茄子刷好油，加盐和胡椒粉，烤到软。同时，加热厚底锅中剩余的油。",
    "Buck up, kid! It's not the end of the game.": "年轻人，振作起来！比赛还未结束呢。",
    "Building a home from scratch can be both exciting and challenging.": "白手起家既激动人心又具有挑战性。",
    "Building the skills required of a user experience designer takes time, patience, and commitment.": "培养用户体验设计师所需的技能需要时间、耐心和投入。",
    "Bung this in the bin, can you?": "你可以把它扔进垃圾箱里吗？",
    "Burning fossil fuels releases carbon dioxide into the atmosphere.": "燃烧化石燃料会向大气中排放二氧化碳。",
    "Burton's text is concise and informative.": "伯顿的文章文字简洁、内容丰富。",
    "Business was booming.": "生意兴隆。",
    "But I'm more afraid to expose my unborn child to the radiation.": "但我更害怕把我未出生的孩子暴露在辐射之下。",
    "But this isn't a simple black and white affair, Marianne.": "但这不是一件简单的非对即错的事情，玛丽安娜。",
    "But today, average is officially over.": "但今天，拥有一般水平已远远不够了。",
    "But what really interests me is electronic music.": "但真正让我感兴趣的是电子音乐。",
    "Buying a laptop proved a necessity and, thankfully, a relative bought me one as a gift.": "事实证明买一台笔记本电脑十分必要，所幸一位亲戚送了我一台作为礼物。",
    "By a stroke of fortune he found work almost immediately.": "他运气好，几乎立刻找到了工作。",
    "By contrast, the comparable figure for Canada is 16 percent.": "对比之下，加拿大的可比数字是16%。",
    "By now I was an ace at driving on the left.": "现在我已经是靠左行驶的高手了。",
    "By now Murphy is Hollywood's top male comedy star.": "现在墨菲已是好莱坞顶级男喜剧明星。",
    "By popular demand, the play will run for another week.": "应广大观众要求，这出戏将加演一周。",
    "By sheer luck nobody was hurt in the explosion.": "万幸的是，没有人在爆炸中受伤。",
    "By the 1920s, the weed was rampant.": "到了20世纪20年代，杂草猖獗。",
    "Cairo is the capital of Egypt.": "开罗是埃及的首都。",
    "Calcium may aid in the prevention of colon cancer.": "钙可能有助于预防结肠癌。",
    "Call the owner to bring the lost pet home.": "打电话让宠物主人把丢失的宠物带回家。",
    "Cameras ready? OK, shoot!": "摄影机准备好了吗？好，开拍！",
    "Can anyone put up bail for you?": "有人保释你吗？",
    "Can I arrange an appointment for Monday?": "我可以安排星期一约见吗？",
    "Can I ask you a favour?": "我能请你帮个忙吗？",
    "Can I be of any assistance?": "我能有所帮助吗？",
    "Can I be of any help to you?": "我能帮你什么忙吗？",
    "Can I borrow a pen from you?": "我可以借用你的钢笔吗？",
    "Can I borrow your calculator?": "我可以借用你的计算器吗？",
    "Can I borrow your umbrella?": "借你的伞用一下行吗？",
    "Can I count on your loyalty?": "我能指望你对我忠诚吗？",
    "Can I go there by subway?": "我可以乘地铁去那里吗？",
    "Can I help you, madam?": "要帮忙吗，夫人？",
    "Can I introduce my wife?": "我来介绍一下我的妻子。",
    "Can I really make a difference to our planet?": "我真的能对地球产生影响吗？",
    "Can I sit next to you?": "我可以坐在你旁边吗？",
    "Can she teach me Spanish?": "她能教我西班牙语吗？",
    "Can we go somewhere warm?": "我们能不能去个暖和的地方？",
    "Can we sort it in linear time?": "我们可以按线性时间对其进行排序吗？",
    "Can you cite another case like this?": "你能举另外一个像这样的实例吗？",
    "Can you cue me when you want me to begin speaking?": "你要我开始讲话时能给我暗示一下吗？",
    "Can you describe what happened that night?": "你能描述一下那天晚上发生的事吗？",
    "Can you feed the cat, please?": "请你喂一下猫好吗？",
    "Can you feel the bump on my head?": "你能摸到我头上那个肿块吗？",
    "Can you float on your back?": "你能仰浮吗？",
    "Can you help me with this box?": "你能帮我搬这个箱子吗？",
    "Can you imagine what future schoolbags will be like?": "你能想象未来的书包是什么样子吗？",
    "Can you manage that suitcase?": "你弄得动那个箱子吗？",
    "Can you retell the story?": "你能复述这个故事吗？",
    "Can you show me how to do it?": "你能教我怎么做吗？",
    "Can you suggest a good dictionary?": "你能推荐一本好词典吗？",
    "Can you tell me the exact time of the meeting?": "你能告诉我会议的确切时间吗？",
    "Candy corn is my favorite Halloween candy.": "玉米糖是我最喜欢的万圣节糖果。",
    "Careful maintenance can extend the life of your car.": "精心保养可延长汽车寿命。",
    "Careful planning is the secret of success.": "仔细计划是成功的诀窍。",
    "Careful preparation for the exam is essential.": "认真准备考试十分必要。",
    "Careless driving can cause serious accidents.": "粗心驾驶可能引发严重事故。",
    "Cars and trucks swooshed past.": "汽车和卡车嗖嗖地疾驶而过。",
    "Cars cause pollution, both smog and acid rain.": "汽车引起污染，既有烟雾又有酸雨。",
    "Cars have become an indispensable part of our lives.": "汽车已成了我们生活中必不可少的一部分。",
    "Cat, cat, eats that rat!": "小猫小猫吃老鼠。",
    "Cathy did a rough calculation.": "凯茜作了一个粗略的计算。",
    "Cell phones provide instant access to people.": "手机为人们提供了即时的联系方式。",
    "Central heating is bad news for indoor plants.": "中央供暖系统不利于室内植物。",
    "Charles displays unreserved admiration for his grandfather.": "查尔斯对他祖父表现出毫不保留的崇敬。",
    "Charles I ruled for eleven years.": "查理一世统治了十一年。",
    'Charlie McCreevy, a European commissioner, warned the IASB that it did "not live in a political vacuum" but "in the real word".': "欧盟委员 Charlie McCreevy 警告国际会计准则委员会，称它“不是生活在政治的真空中”，而是“生活在真实的世界中”。",
    "Check out the new website. It's the bomb!": "看一看这新网站。简直是太棒了！",
    "Children are curious about the world.": "孩子们对世界充满好奇。",
    "Children are often more resilient than adults.": "孩子的适应和恢复能力往往比成年人更强。",
    "Children learn faster than adults.": "孩子比大人学得快。",
    "Children like to share interests and enjoyments with their parents.": "孩子们喜欢同父母一起分享各种兴趣和乐事。",
    "Children need a caring environment.": "儿童需要一个充满关怀的环境。",
    "China covers large areas and has a great population.": "中国幅员辽阔，人口众多。",
    "China has always fascinated me.": "中国一直令我心驰神往。",
    "China will further expand the scope of its opened-up areas.": "中国要进一步扩大开放范围。",
    "Choose wisely how you spend your spare time and with whom you spend it.": "明智地选择如何度过你的空闲时间，以及和谁一起度过。",
    "Christie looked relaxed and calm as he faced the press.": "克里斯蒂面对媒体时显得轻松而镇静。",
    "Christina dimly recalled the procedure.": "克里斯蒂娜隐约地记起了那个步骤。",
    "Cigarettes are highly addictive.": "香烟非常容易使人上瘾。",
    "Claire worked to beautify the garden.": "克莱尔为美化花园工作着。",
    "Clay is a plastic substance.": "黏土是可塑物质。",
    "Coconut is a basic ingredient for many curries.": "椰子是多种咖喱菜的基本成分。",
    "Coffee is a fragrant beverage.": "咖啡是一种香味浓郁的饮料。",
    "Collaborate with people who have complementary expertise.": "与具有互补专长的人合作。",
    "Colour has a profound, though often subliminal, influence on our senses and moods.": "颜色对我们的感觉和情绪有一种很深远的影响，尽管常常是潜意识的。",
    "Come on, follow me, follow me, yeah.": "来吧，跟着我，跟紧我。",
    "Comedy is the new rock and roll.": "说笑表演风头直追摇滚乐。",
    "Comics tend to perpetuate the myth that 'boys don't cry'.": "连环画往往在延续着“男儿有泪不轻弹”的神话。",
    "Common salt is a compound of sodium and chlorine.": "普通食盐是钠和氯的化合物。",
    "Compare the two pictures and find the differences.": "比较这两幅图，找出不同之处。",
    "Complaints seemed to be an everyday occurrence.": "投诉似乎成了天天发生的事。",
    "Compton was sending the ball here, there, and everywhere with each stroke.": "康普顿把球发到这儿，发到那儿，每一次击球都打到不同地方。",
    "Computer access will penetrate all groups in society.": "计算机的使用将会渗透到社会方方面面。",
    "Computers, far from destroying jobs, can create employment.": "计算机远非破坏就业，而是能创造就业。",
    "Concrete is a mixture of sand and cement.": "混凝土是沙和水泥的混合物。",
    "Conductors don't have to be arrogant and untouchable—they can be accessible.": "指挥不必傲慢且高不可攀——他们可以是平易近人的。",
    "Conservationists are mostly wedded to preserving diversity in nature.": "自然环境保护主义者大多致力于保持物种的多样性。",
    "Consumers like being able to visually examine the color of the milk.": "消费者喜欢能够直观地检查牛奶的颜色。",
    "Controls were used to redistribute or redirect resources.": "采取了管制措施来重新分配资源或转变资源投放方向。",
    "Cooler weather is forecast for the weekend.": "预报本周末天气较凉。",
    "Cooperative activity is essential to effective community work.": "要把社区工作做好，协作活动是必不可少的。",
    "Could you babysit for us on Friday?": "星期五你能帮我们照看孩子吗？",
    "Could you be an astronaut?": "你能成为宇航员吗？",
    "Could you do me a favor and open the window?": "能帮我个忙，把窗户打开吗？",
    "Could you fetch me my bag?": "你能帮我去取我的包吗？",
    "Could you mend my bike for me?": "你能帮我修一下自行车吗？",
    "Could you ring for a cab?": "你打电话叫辆出租车来好吗？",
    "Could you say it again, please?": "请再说一遍好吗？",
    "Countless studies demonstrate that people can restructure their emotional state using emotion-refocusing techniques.": "无数的研究表明，人们可以利用情绪重新聚焦技巧来调整他们的情绪状态。",
    "Couples strolled leisurely along the beach.": "成双成对的情侣沿着海滩悠然漫步。",
    "Courts can be frightening and arbitrary.": "法院可能令人恐惧且裁决武断。",
    "Cross decided to beg and wheedle a bit.": "克罗斯决定小小地乞求和哄骗一下。",
    "Currently, there are no guidelines regarding when to administer this drug.": "目前，对于何时给予这种药物还没有指导方针。",
    "Daily facial exercises help to retain the skin's elasticity.": "每日的面部运动有助于保持皮肤弹性。",
    "Daniel's early exposure to motor racing did not excite his interest.": "丹尼尔早期对赛车运动的接触并没有激起他的兴趣。",
    "Dave and I go back twenty years.": "我和戴夫相识有二十年了。",
    "David gave the door a kick and it flew open.": "戴维踢了门一脚，门一下子开了。",
    "David left his boring job to go on a journey of self-discovery.": "戴维辞掉了他那份无聊的工作，走上自我发现的道路。",
    "Dawn was breaking when they finally left.": "他们终于离开时正是破晓时分。",
    "December is the last month of the year.": "十二月是一年的最后一个月。",
    "Deer had stripped the tree of its bark.": "鹿啃掉了树皮。",
    "Defeat and failure make people humble.": "挫折和失败会使人谦卑。",
    "Dementia is not an inevitable part of the normal aging process.": "痴呆症并不是正常衰老过程中不可避免的一部分。",
    "Dennis made friends easily.": "丹尼斯容易交上朋友。",
    "Deserts in sub-Saharan Africa will diminish gradually.": "撒哈拉以南非洲的沙漠将逐渐减少。",
    "Despite his lack of experience, he got the job.": "尽管缺乏经验，他还是得到了那份工作。",
    "Despite the rain, they continued the game.": "尽管下着雨，他们还是继续比赛。",
    "Dianne is a good developer.": "Dianne 是一个优秀的程序员。",
    "Did I pronounce your name correctly?": "我把你的名字读对了吗？",
    "Did you choose an oval shape?": "你选择了椭圆形的吗？",
    "Did you have a chance to do any sightseeing ?": "你有没有出去游览的机会？",
    "Did you play the piano as a child?": "你小时候弹钢琴吗？",
    "Diet and exercise are equally important.": "饮食和锻炼同样重要。",
    "Diplomacy is better than war.": "采取外交手段胜于诉诸战争。",
    "Do it, appreciate it, attempt it now!": "去做，去欣赏，去尝试！",
    "Do not defraud your neighbor or rob him.": "不可欺骗你的邻舍，也不可抢劫他。",
    "Do not misunderstand me.": "不要误解我的意思。",
    "Do one thing, with all your focus and energy, and do it right.": "集中你所有的注意力和精力去做一件事，然后把它做好。",
    "Do something specific to help those in need.": "做一些具体的事情来帮助那些需要帮助的人。",
    "Do we have a blank video ?": "我们有空白录像带吗？",
    "Do you ever wonder why a fall leaf changes color?": "你们有没有想过为什么落叶会变色？",
    "Do you go sailing often?": "你常去驾帆船玩吗？",
    "Do you have a lot of luggage?": "你的行李多吗？",
    "Do you have a PE lesson on Friday?": "你们周五有体育课吗？",
    "Do you like cabbage?": "你喜欢卷心菜吗？",
    "Do you like to go swimming?": "你喜欢去游泳吗？",
    "Do you still practise your religion?": "你还奉行你的宗教信仰吗？",
    "Do you think you'll pledge this semester?": "这学期你想加入大学生联谊会吗？",
    "Do you want a ride? Jump in.": "你想搭车吗？快上来吧。",
    "Do you want an ice cream?": "你想来个冰激凌吗？",
    "Do you want some chocolate?": "你想吃点巧克力吗？",
    "Do you want to go for a pint later?": "待会儿你想去喝一品脱啤酒吗？",
    "Do your ankles swell at night?": "你的脚踝晚上会肿吗？",
    "Doctors are pushing for a ban on all cigarette advertising.": "医生们正力求禁止所有香烟广告。",
    "Doctors battled throughout the night to save her life.": "医生们奋战了整个晚上来抢救她的生命。",
    "Does it constitute a threat to the rest of the world?": "它对世界其他地区构成威胁吗？",
    "Does it corrupt or instruct our children?": "那它会使我们的孩子堕落，还是会教导他们呢？",
    "Does it lift your spirits on a bad day?": "它会让你在糟糕的日子里振作起来吗？",
    "Does this friendship strengthen me or weaken me?": "这段友谊是让我变强还是变弱？",
    "Dogs can be a particular comfort to those with chronic diseases.": "狗能给慢性病患者带来特别的慰藉。",
    "Don't always compare yourself with others.": "不要总是拿自己和别人比较。",
    "Don't argue with your mother!": "不要和你妈妈争论！",
    "Don't assume that everyone agrees with you.": "别想当然地以为每个人都同意你的看法。",
    "Don't be afraid of making mistakes.": "别害怕犯错。",
    "Don't be so heavy on her—it wasn't her fault.": "别对她这么苛刻—这不是她的过错。",
    "Don't be so picky.": "不要那么挑剔。",
    "Don't be so sad!": "别那么难过！",
    "Don't be upset—I'm sure she meant it as a compliment.": "别烦恼—我肯定她的原意是要称赞你的。",
    "Don't chew, break, or crush the tablet.": "不要咀嚼、咬破或压碎药片。",
    "Don't confuse liberty with indulgence.": "不要把自由与放纵混为一谈。",
    "Don't disturb Jane, she's studying for her exams.": "不要打扰简，她正在温习功课，准备考试呢。",
    "Don't forget to bring your dictionary.": "别忘了带上你的词典。",
    "Don't get your dress dirty!": "别把你的连衣裙弄脏了！",
    "Don't go too fast —gently does it!": "别太快—慢点吧！",
    "Don't hesitate to ask me if you have questions.": "有问题尽管问我。",
    "Don't judge a book by its cover.": "不要以貌取人。",
    "Don't kick up a row about such trifle.": "不要为这种小事去胡闹。",
    "Don't let this defeat dishearten you.": "不要因这次失败而气馁。",
    "Don't limit yourself because something looks too difficult to implement.": "不要因为有些事情看起来很难执行而限制自己。",
    "Don't miss this opportunity.": "别错过这次机会。",
    "Don't shoot—I surrender.": "别开枪—我投降。",
    "Don't spoil the children.": "不要溺爱孩子。",
    "Don't tell me you've split another pair of pants!": "你不会又把一条裤子撑破了吧！",
    "Don't worry— I'll see to it.": "别担心—这事儿我来处理。",
    "Don't you believe in equality between men and women?": "难道你不相信男女平等吗？",
    "Dr. Brian was a good listener.": "布赖恩医生是一位不错的倾听者。",
    "Dr. Susan Hankinson has studied the dietary habits of more than 50,000 women.": "苏珊·汉金森博士研究了五万多名妇女的饮食习惯。",
    "Drink less cola and drink more water.": "少喝可乐，多喝水。",
    "Driver fatigue was to blame for the accident.": "这个事故是驾驶员疲劳所致。",
    "Dry curly hair naturally for maximum curl and shine.": "让卷发自然地风干以最大限度地增加头发的卷曲和光泽。",
    "Dry wood makes a good blaze.": "干木柴烧得旺。",
    "During October 1918 the Austro-Hungarian Empire began to disintegrate.": "1918年10月期间奥匈帝国开始瓦解。",
    "During the war their lands were occupied by the enemy.": "战争期间他们的土地被敌人占据了。",
    "During their talks, the two presidents discussed the transit of goods between the two countries.": "在会谈中，两位总统讨论了两国之间货物的运输。",
    "Each and every trainer should give you a complimentary session.": "每一位教练都应该为你提供一节免费体验课。",
    "Each bracket is fixed to the wall with just three screws.": "每个托架只用3颗螺钉固定在墙上。",
    "Each circle symbolically represents the whole of humanity.": "每个圆圈都象征性地代表全人类。",
    "Each poster is signed by the artist.": "每张海报都由这位美术家签了名。",
    "Each ticket admits one adult.": "每张票只准许一位成人入场。",
    "Each volume is bound in bright-coloured cloth.": "每一册都用颜色鲜亮的布料装订。",
    "Each year it produces a fine crop of fruit.": "每年这里的水果收成都不错。",
    "Earthworms do the important job of aerating the soil.": "蚯蚓做了使土壤透气的重要工作。",
    "Eat less candy and chocolate!": "少吃糖果和巧克力！",
    "Economic prosperity depends critically on an open world trading system.": "经济繁荣关键取决于一个开放的世界贸易体系。",
    "Ed played at being a pirate.": "埃德假扮海盗。",
    "Education is essential for a healthy democracy.": "教育对健全的民主制度至关重要。",
    "Education itself is a kind of creation.": "教育本身就是一种创造。",
    "Education should be closely relevant to students' needs.": "教育应该与学生的需要紧密相关。",
    "Efforts should be exerted on pollution prevention instead of on remedial measures.": "应该努力预防污染，而不是采取补救措施。",
    "Eighty million years ago, dinosaurs ruled the earth.": "八千万年前，地球是恐龙的天下。",
    "Einstein had the chutzpah to discard long-established theory.": "爱因斯坦拥有抛弃早已既定的理论之胆识。",
    "Einstein was one of the greatest thinkers of the 20th century.": "爱因斯坦是20世纪最伟大的思想家之一。",
    "Elaine went outside to inspect the playing field.": "伊莱恩到外边去检查运动场。",
    "Eleanor began to keep a diary.": "埃莉诺开始记日记了。",
    "Element 43 has a very fast rate of decay.": "43号元素的衰变速度非常快。",
    "Emma bore a son called Karl.": "埃玛生了个儿子，取名卡尔。",
    "Emma, I trust your opinion a great deal.": "埃玛，我非常相信你的观点。",
    "Employers cannot discriminate on grounds of age.": "雇主不得有年龄歧视。",
    "Energy consumption rises as countries industrialize.": "能源消耗随着各国工业化而增加。",
    "English is my best subject.": "英语是我学得最好的一门科目。",
    "Ensure the guard is in place before operating the machine.": "一定要在防护装置放到位后再开机器。",
    "Entertaining in style needn't mean spending lavishly.": "时尚娱乐并不意味着要无度地花钱。",
    "Entry to the museum is free.": "这座博物馆免费参观。",
    "Eric, as elusive as ever, was nowhere to be found.": "埃里克总是这样神出鬼没，哪儿也找不着。",
    "Essence is an intangible item that is not of this world.": "本质是一种不存在于这个世界的无形的东西。",
    "EU citizens can now travel freely between member states.": "欧盟国家的公民现在可以在成员国之间自由旅行。",
    "Even better would be to help elevate notions of beauty beyond the material standards of a particular industry.": "更好的办法是帮助提升美的概念，超越特定行业的物质标准。",
    "Even the mention of her name makes him blush.": "甚至提到她的名字他也会脸红。",
    'Even using a "hands-free" device can divert a driver\'s attention to an alarming extent.': "即使使用“免提”设备，也会在令人担忧的程度上转移司机的注意力。",
    "Eventually your child will leave home to lead her own life, but in the meantime she relies on your support.": "最终你的孩子将会离开家去过她自己的生活，不过在此期间她依赖你的支持。",
    "Every autumn I go to the county fair.": "每个秋季我都去县里的集市。",
    "Every nerve in her body was tense.": "她的每一根神经都绷得紧紧的。",
    "Every parish was named after a saint.": "每个教区都以一个圣徒的名字命名。",
    "Every room has a window facing the ocean.": "每个房间都有一扇面对大海的窗。",
    "Every single person on the planet has a story.": "地球上的每个人都有自己的故事。",
    "Everyone can contribute to protecting the environment.": "每个人都能为保护环境出一份力。",
    "Everyone has a right to a fair trial.": "每个人都有权获得公正的审判。",
    "Everyone in the community helped clean the park.": "社区里的每个人都帮忙打扫了公园。",
    "Everyone marvelled at his courage.": "人人对他的勇气都惊叹不已。",
    "Everyone must assume his share of the responsibility to protect the environment.": "每个人都必须承担起保护环境的责任。",
    "Everyone should have equal opportunities in education.": "每个人都应该享有平等的受教育机会。",
    "Everyone would stand up when the teacher entered the classroom.": "老师走进教室时大家都会起立。",
    "Everyone's fingerprints are unique.": "每个人的指纹都是独一无二的。",
    "Everything was going to be just fine.": "一切都会好起来的。",
    "Excellence does not emerge without appropriate help.": "没有适当的帮助，卓越是不会出现的。",
    "Exceptional students are given free tuition.": "表现优异的学生免交学费。",
    "Excuse me, is this your ruler?": "打扰一下，这是你的尺子吗？",
    "Excuse me, where can I take metro line 8?": "抱歉，哪里可以乘地铁八号线？",
    "Experience is what matters—age is of secondary importance.": "重要的是经验—年龄是次要的。",
    "Experts are trying to devise ways to clean up the huge slick.": "专家们在努力想出清除大面积浮油的办法。",
    "Experts estimate that the work will take two weeks.": "专家估计这项工作需要两周时间。",
    "Experts generally agree that diet has an important bearing on your general health.": "专家们普遍认可饮食与你的总体健康有着重要关系。",
    "Extra credit is always a good incentive for students.": "额外学分对学生来说总是一个很好的激励。",
    "Extracting information about the large-scale composition of a planet from a sample weighing a millionth of a gram was a fascinating example of scientific endeavour.": "从重量为百万分之一克的样品中提取有关行星宏观组成的信息是一个极为有趣的科学尝试实例。",
    "Extreme conditions produce extremely tough plants.": "极端的条件会培养出极其坚韧的植物。",
    "Facing the complicated situation, he took everything coolly.": "面对复杂的形势，他却淡然处之。",
    "Failures can help us learn and overcome our fears.": "失败可以帮助我们学习并克服恐惧。",
    "Fair and foul are near of kin.": "美和丑是近亲。",
    "Fame can be a two-edged sword.": "名声是把双刃剑。",
    "Family therapy showed us how to communicate with each other.": "家庭疗法向我们展示了如何相互沟通。",
    "Farmers grow rice in the rich soil.": "农民们在肥沃的土地上种水稻。",
    "Farmers worked the fertile valleys.": "农民们开垦了这个肥沃的山谷。",
    "Father, I cannot lie to you.": "爸爸，我不能对你说谎。",
    "Father's occupation is police.": "爸爸的职业是警察。",
    "Feelings of guilt seared him.": "他深感内疚。",
    "Feet had worn a path in the rock.": "脚步已在岩石里踏出一条小径。",
    "Felipe was in uniform for the parade.": "费利佩穿着游行服装。",
    "Few can resist the lure of adventure.": "很少有人能抵御历险的诱惑力。",
    "Few firms will be willing to gamble on new products.": "很少有公司愿意在新产品上冒险。",
    "Few mathematical constructs seem as conceptually simple as that of randomness.": "很少有数学结构在概念上像随机性那样简单。",
    "Few will argue with this conclusion.": "很少有人会不同意这个结论。",
    "Fewer workers are needed to solder circuit boards.": "焊接电路板需要较少的工人。",
    "Fifty is the new forty.": "四十尚未老，五十正当年。",
    "Find something that takes you out of your comfort zone or that you love to do.": "找到一些把你带离舒适区的事或你热爱的事。",
    "Find your own balance.": "找到你自己的平衡。",
    "Finding a pursuit that excites you can improve anyone's life.": "找到一个令人兴奋的追求可以改善所有人的生活。",
    "Firecracker sound could not wake you up.": "鞭炮声吵不醒你。",
    "First, I wanted to be a fireman, whose uniform looked so cool.": "起初，我想成为一名消防员，他们的制服看起来很酷。",
    "Fish take in oxygen through their gills.": "鱼用鳃吸取氧气。",
    "Fit people are better able to cope with stress.": "健康的人较能应付压力。",
    "Five, four, three, two, one, zero... We have lift-off.": "五、四、三、二、一、零… 我们升空了。",
    "Flour is sold by the kilogram.": "面粉按公斤出售。",
    "Food is an important part of Chinese culture.": "饮食是中国文化的重要组成部分。",
    "Food was becoming scarce.": "食物越来越紧缺。",
    "For a novelist, that's quite an accomplishment.": "对于一个小说家来说，那是一个了不起的成就。",
    "For a time the two trains ran parallel, now one gaining a little, now the other.": "有一段时间，两列火车平行行驶，有时一列火车稍微靠前，有时则是另一列。",
    "For example, a basic aircraft carrier is made of 60,000 tons of steel.": "例如，一艘基本的航空母舰是由6万吨钢铁制造的。",
    "For foreign orders postage is extra.": "对于国外订单，邮资是另计的。",
    "For foreigners, it's hard to memorize them.": "对于外国人来说，很难记住它们。",
    "For instance, my neighbor is a master carpenter.": "例如，我的邻居是个木工大师。",
    "For many, the post office is the only link with the outside world.": "对许多人来说，邮局是与外界联系的惟一纽带。",
    "For me, fame is like rocket fuel.": "对我来说，名声就像火箭燃料。",
    "For starters, protein is critical for every cell in our body.": "首先，蛋白质对我们身体的每个细胞都至关重要。",
    "For the sake of the child she resolved to be brave.": "为了孩子，她决心要勇敢起来。",
    "Ford vowed that he would sooner burn his factory to the ground than build a single vehicle for war purposes.": "福特起誓说，他宁愿把自己的工厂烧毁，也不为战争生产一辆汽车。",
    "Forget Gaia, save a marsh; forget the planet, save a frog.": "忘记地球，去拯救一片湿地；忘记行星，去拯救一只青蛙。",
    "Formal language is the kind of language you find in textbooks, reference books and in business letters.": "正式语体是你在教科书、参考书和商务信函中看到的用语。",
    "Frances decided to conceal the machine behind a hinged panel.": "弗朗西丝决定把那台机器藏到一块可开合的镶板后面。",
    "Frank ran errands for a seedy local villain.": "弗兰克为当地一个声名狼藉的恶棍跑腿。",
    "Frequent practice makes perfect.": "勤加练习，熟能生巧。",
    "Friends gave me a great deal of encouragement.": "朋友们给了我极大的鼓励。",
    "Frogs will usually breed in any convenient pond.": "青蛙通常在任何适宜的水塘里繁殖。",
    "From a medical standpoint a week is usually not a consequential delay.": "从医学观点看，一周通常不被视为是严重的拖延。",
    "From a very early age, some children exhibit better self-control than others.": "有些孩子在很小的时候就表现出比其他孩子更好的自我控制能力。",
    "From climate change to the ongoing pandemic and beyond, the issues facing today's world are increasingly complex and dynamic.": "从气候变化到持续存在的大流行病以及其它问题，当今世界面对的问题越来越复杂多变。",
    "From now on I'll be more careful.": "从今以后，我会更加细心。",
    "From steel mills to paper factories, industry eats up about a third of the world's energy.": "从钢铁厂到造纸厂，工业消耗了世界约三分之一的能源。",
    "From that vantage, an officer could oversee the crowd.": "从那个有利位置上，警察可以监督人群。",
    "From the holistic perspective, you see yourself as an integral part of the universe as a whole.": "从整体的视角来看，你把自己看作整个宇宙不可分割的一部分。",
    "Fu Xi discovered the flow between heaven and earth.": "伏羲发现了天地间的流动之气。",
    "Fujitsu took over another American firm, Amdal, to help it to make and sell machines compatible with IBM in the United States.": "富士通接管了另一家美国公司安岛，以帮助其在美国生产并销售与IBM兼容的机器。",
    "GAE does have some rules that you might not be accustomed to, like the 30-second request-response guideline.": "GAE 确实有一些您可能不习惯的规则，如30秒请求响应准则。",
    "Gambling was his ruin.": "赌博毁了他。",
    "Gandhi was an inspirational figure.": "甘地是一位有感召力的人物。",
    "Gender inequality continues to frustrate a lot of female employees.": "性别不平等仍然让许多女员工感到沮丧。",
    "General Motors acquired a 50% stake in Saab for about $400m.": "通用汽车公司以大约4亿美元获得了萨博50%的股份。",
    "General optimism and pessimism count.": "总体上的乐观和悲观都很重要。",
    "Gerda went to the Ranunculuses, that looked forth from among the shining green leaves.": "格尔达走到金凤花那儿去，金凤花在闪光的绿叶中向外张望。",
    "Germany and France share a border and a currency but are frequently at odds.": "德国与法国陆地接壤、货币通用，两国却时常存在分歧。",
    "Get your official Junior Ranger Badge.": "获得正式的初级护林员徽章。",
    "Get yourself a sturdy file box and a set of file folders, and set up a folder for each class.": "准备一个坚固的文件盒以及一些文件夹，为每一门课都建立一个文件夹。",
    "Ghana's main export is cocoa.": "加纳的主要出口产品是可可。",
    "Gimlin kept a rifle trained on the beast.": "吉姆林用步枪瞄准野兽。",
    "Girls, you're being very naughty.": "姑娘们，你们太调皮了。",
    "Give me a fine fat goose.": "给我一只漂亮的肥鹅。",
    "Give me thy hand, give me thy cheek—lord, I am like to die of very joy!": "把你的手给我，把你的脸给我——天啊，我简直要乐死了！",
    "Give your shoes a shine, sir?": "先生，需要擦鞋吗？",
    "Go ahead, treat yourself well.": "去吧，好好对待自己。",
    "Go along this street and turn left at the second crossing.": "沿着这条街直走，在第二个十字路口左转。",
    "Go for it , John! You know you can beat him.": "努力争取吧，约翰！你知道你是可以打败他的。",
    "Go now and tell your mistress.": "现在去告诉你的女主人。",
    "Go to the playground and have fun.": "去操场玩吧。",
    "God willing, there will be a breakthrough.": "天公作美的话，会有所突破。",
    "Goldsmith has repaired the roof to ensure the house is windproof.": "戈德史密斯已经修理了房顶以确保房子可以抵御狂风。",
    "Good hygiene helps to minimize the risk of infection.": "保持清洁有助于最大限度地减少感染的危险。",
    "Good luck—I'm rooting for you!": "祝你好运—我支持你！",
    "Government monitors will continue to accompany reporters.": "政府监督员们将继续陪同记者们。",
    "Government should encourage business to invest more on sustainable energies.": "政府应该鼓励企业加大对可持续能源的投资。",
    "Governments need to formulate energy policies that promote economically and environmentally sound development.": "各国政府需要制定能够促进经济和环境协调良性发展的能源政策。",
    "Grab a seat , I won't keep you a moment.": "赶紧找个座位吧，我不会耽误你太多工夫。",
    "Graham began to cough violently.": "格雷厄姆开始剧烈地咳嗽。",
    "Grain output shot up.": "粮食产量激增。",
    "Grasses were moist with dew.": "草被露水沾湿了。",
    "Great emphasis is placed on education.": "教育受到高度重视。",
    "Greenfly can literally suck a plant dry.": "蚜虫的确能把一株植物吸干。",
    "Guards have been posted along the border.": "边界上已部署了边防岗哨。",
    "Guess who I met at the grocery store.": "猜猜看我在杂货店遇到谁了。",
    "Guess who I ran into today!": "猜猜我今天碰见谁了！",
    "Guess who I've just seen!": "你猜我刚才见到谁了！",
    "Hamilton isn't the only educator crossing the Atlantic.": "汉密尔顿并不是唯一一个跨越大西洋（去外国任职）的教育家。",
    "Hang on tight. We're off!": "抓紧，我们出发了！",
    "Hard work helped him achieve his goal.": "他靠努力实现了目标。",
    "Harry took a sip of bourbon.": "哈里喝了一小口波旁威士忌酒。",
    "Has the jury reached a verdict ?": "陪审团作出裁定了吗？",
    "Has the postman been yet?": "邮递员来过了吗？",
    "Have a little nap after lunch.": "午饭后小睡一会儿。",
    "Have you any idea where the rumour started?": "你知不知道谣言是从哪儿传出来的？",
    "Have you come to register at the school?": "你到学校来注册过了吗？",
    "Have you decided on a working title for your thesis yet?": "你选了论文的暂定题目吗？",
    "Have you flushed the toilet?": "你冲厕所了吗？",
    "Have you guessed the riddle yet?": "你猜出那个谜语了吗？",
    "Have you sent your mother a postcard yet?": "你给你母亲寄明信片了没有？",
    "He always gives priority to other people rather than to himself.": "他总是优先考虑别人而不是自己。",
    "He always sparkles at parties.": "在各种聚会上，他总是光芒四射。",
    "He and Heidi together put the heavy sheet on, tucking the ends in well.": "他和海蒂一起把厚厚的被单盖上，把边沿掖好。",
    "He and his wife live in North Carolina, where he is a psychiatrist.": "他和妻子住在卡罗莱纳州北部，在那里他是一名精神病医生。",
    "He argued for the frontier as an agent of social change.": "他主张将边界作为社会变革的推动者。",
    "He arose at dawn.": "他黎明即起。",
    "He arranged traditional folk songs for the piano.": "他把传统民歌改编成钢琴曲。",
    "He ascended to the peak of sporting achievement.": "他达到了运动成就的顶峰。",
    "He ate a substantial breakfast.": "他吃了一顿丰盛的早餐。",
    "He ate the apple, stalk and all.": "他把那个苹果吃了个干净，连梗都没剩下。",
    "He banged the money down on the counter.": "他把钱往柜台上砰地一掷。",
    "He battled cancer for four years.": "他同癌症斗争了四年。",
    "He began a new magazine on post-war architecture.": "他创办了一份专论战后建筑的新杂志。",
    "He behaved like a true gentleman.": "他的行为像个真正的绅士。",
    "He believes in God.": "他信奉上帝。",
    "He believes that, in time, Ethiopia could be an exporter of electricity to Europe.": "他相信，总有一天，埃塞俄比亚会成为欧洲的电力出口国。",
    "He bought a new coat for me.": "他给我买了一件新外套。",
    "He bought her some roses at the florist's in the mall.": "他在购物中心的花店里为她买了一些玫瑰。",
    "He broke his nose in the fight.": "他打架时打断了鼻梁。",
    "He broke the wax seal and unrolled the paper.": "他揭去封蜡，把纸卷展开。",
    "He brought up the orphan and passed onto him his knowledge of medicine.": "他把一个孤儿养大，并且把自己的医术传给了他。",
    "He called them several times to inquire about job possibilities.": "他给他们打了几次电话打听就业的可能性。",
    "He came along to lend me moral support.": "他来给予我精神上的支持。",
    "He came barreling down the hill and smashed into a phone booth.": "他沿山坡飞驰下来，撞在了一个电话亭上。",
    "He came on stage amid clapping and cheering.": "他在掌声和欢呼声中走上舞台。",
    "He can comfortably afford the extra expense.": "他支付这些额外的费用毫无问题。",
    "He can now walk unaided.": "他现在能独自行走了。",
    "He can suit his conversation to whoever he's with.": "无论跟谁说话，他都能说到一块儿。",
    "He can't endure being defeated.": "他无法忍受失败。",
    "He caught a glimpse of her in the crowd.": "他一眼瞥见她在人群里。",
    "He checked cars and houses nearby for survivors, then ran to the command center.": "他检查了附近的汽车和房屋，寻找幸存者，然后跑到指挥中心。",
    "He claims that he saw the whole thing.": "他声称自己目睹了整个过程。",
    "He claims to be an expert in astronomy.": "他声称自己是天文学专家。",
    "He clicked off the radio.": "他咔嗒一声关上了收音机。",
    "He collapsed from acute renal failure.": "他的身体因严重的肾衰竭而垮掉了。",
    "He commanded his men to retreat.": "他命令手下撤退。",
    "He continued to pursue his goal of becoming an actor.": "他继续追求他成为演员的目标。",
    "He could barely afford the fare.": "他几乎付不起车费。",
    "He could be a bit of a nuisance when he was drunk.": "他喝醉时会是一个有点令人讨厌的人。",
    "He could imitate in speech or writing most of those he admired.": "他能在口语或书写中模仿大多数他崇拜的人。",
    "He could reply like a sailor.": "他就可以像水手一样回答。",
    "He could smell the bacon grease.": "他闻到了一股熏肉的油脂味儿。",
    "He could wind up in gaol.": "他可能最后会进监狱。",
    "He couldn't conceal his envy of me.": "他掩饰不住对我的忌妒。",
    "He cracked his whip and the horse leapt forward.": "他甩了个响鞭，马儿就奋蹄向前奔去。",
    "He cut quite a dash in his uniform.": "他穿着这身制服显得特帅。",
    "He danced off down the road.": "他沿着马路蹦蹦跳跳地走了。",
    "He daydreams of being a famous journalist.": "他梦想成为一个有名的记者。",
    "He decided to abandon the plan.": "他决定放弃这个计划。",
    "He decided to devote the rest of his life to scientific investigation.": "他决定把余生奉献给科学研究。",
    "He decided to immigrate to Australia to find work.": "他决定移居到澳大利亚找个工作。",
    "He decided to lead a more settled life with his partner.": "他决定与他的伴侣过一种更为安定的生活。",
    "He dedicated his life to helping the poor.": "他毕生致力于帮助穷人。",
    "He defeated the champion in three sets.": "他三盘击败了冠军。",
    "He depended on his writing for his income.": "他靠写作谋生。",
    "He derived great pleasure from painting.": "他从绘画中得到极大的乐趣。",
    "He dictated a letter to his secretary.": "他向秘书口授信稿。",
    "He did a little dance of triumph.": "他兴高采烈地舞动了几步。",
    "He did not confine himself to the one language.": "他没把自己局限于这一门语言。",
    "He did not foresee any problems.": "他没有预见到任何问题。",
    "He did not mention the quarrel with his wife.": "他没有提起和妻子的争吵。",
    "He did this sixteen times.": "他这样做了十六次。",
    "He died for a noble cause.": "他为了高尚的事业而牺牲。",
    "He does not want to interfere in the internal affairs of another country.": "他不想干涉他国的内部事务。",
    "He doesn't scare easily.": "他不轻易害怕。",
    "He drew a circle in the sand with a stick.": "他用枝条在沙地上画了一个圆。",
    "He drew his chair nearer the fire.": "他把椅子轻轻拉近火边。",
    "He drew on an American cigarette.": "他吸了一口美国香烟。",
    "He drifted into publishing and discovered an aptitude for working with accounts.": "他偶入出版界，发现自己具有管账的天资。",
    "He drove by with a big load of hay.": "他开着装满干草的车过去了。",
    "He dug his fork into the steak.": "他把餐叉叉进牛排。",
    "He earned a reputation as an expert on tax law.": "他赢得了税法专家的美名。",
    "He easily outpaced the other runners.": "他轻而易举地超过了其他赛跑选手。",
    "He elucidated a point of grammar.": "他解释了一个语法要点。",
    "He even earned his opponents' grudging respect.": "他甚至令对手也不得不尊重他。",
    "He eventually rose to the rank of captain.": "他最终升到了船长的职位。",
    "He faced imprisonment for contempt of court.": "他因藐视法庭罪而面临监禁。",
    "He faces growing unease among the Democrats about the likelihood of war.": "他面对着民主党人对战争可能性的日益增加的不安。",
    "He failed the oral.": "他口试不及格。",
    "He feels we should act with despatch.": "他觉得我们应该迅速行动。",
    "He fell into a deep dreamless sleep.": "他酣然入睡，一夜无梦。",
    "He felled, peeled, and hewed his own timber.": "他自己砍树、剥皮并劈成木材。",
    "He felt a sudden tender pity for her.": "他突然对她起了温柔的同情心。",
    "He felt impelled to investigate further.": "他觉得有必要作进一步调查。",
    "He finally actualized his dream.": "他最终实现了自己的梦想。",
    "He fixed her with an angry stare.": "他生气地盯着她。",
    "He flicked a switch and all the lights went out.": "他啪的一声按了下开关，灯全熄了。",
    "He flicked a wet towel at me.": "他用湿毛巾轻打我。",
    "He folded the map up and put it in his pocket.": "他把地图折叠起来，放进了口袋。",
    "He foraged in the refrigerator for munchies.": "他在冰箱里搜找零食。",
    "He found the test difficult but nevertheless made a good stab at it.": "尽管他觉得试题很难，但还是尽力去做了。",
    "He frequently donates large sums to charity.": "他经常向慈善机构大笔捐款。",
    "He galloped his horse home.": "他骑着马飞奔回家。",
    "He gave a brief introduction to the topic.": "他简要介绍了这个话题。",
    "He gave a self-deprecating shrug.": "他自谦地耸耸肩。",
    "He gave her an encouraging pat on the shoulder.": "他轻拍她肩膀以示鼓励。",
    "He gave me an approving nod.": "他向我点头表示同意。",
    "He gave my hand a little squeeze.": "他轻轻捏了捏我的手。",
    "He gave the waiter a generous tip.": "他给了服务员很多小费。",
    "He gave them a splendid lunch of smoked salmon.": "他款待了他们一顿极好的熏三文鱼午餐。",
    "He gave up the crutch of alcohol.": "他不再依赖酒精。",
    "He got an award for bravery.": "他因英勇受奖。",
    "He grimaced at the bitter taste.": "他一尝那苦味，做了个怪相。",
    "He had a black patch over one eye.": "他一只眼戴着黑眼罩。",
    "He had a firm, square jaw.": "他的下巴方正而坚定。",
    "He had a good memory, and total recall of her spoken words.": "他有好记性，能完全回忆出她说过的话。",
    "He had a great zest for life.": "他对生命有着极大的热情。",
    "He had a pleasant, lilting northern accent.": "他带着悦耳的，抑扬顿挫的北方口音.",
    "He had a precious gold ring.": "他有一枚珍贵的金戒指。",
    "He had a puckish sense of humour.": "他有种爱搞怪的幽默感。",
    "He had a scar on his forehead.": "他前额上有个伤疤。",
    "He had a soft, almost musical voice.": "他有着轻柔悦耳的嗓音。",
    "He had always been able to count on her wise counsel.": "他总是能够指望她明智的忠告。",
    "He had an earache and a fever.": "他耳痛，发烧。",
    "He had an ice-cream soda.": "他喝了一杯冰激凌果味汽水。",
    "He had an inborn talent for languages.": "他有天生的语言才能。",
    "He had an intuitive sense of what the reader wanted.": "他能直觉地感到读者需要什么。",
    "He had an operation on his heel last week.": "他上星期脚后跟做了手术。",
    "He had begun to feel sleepy.": "他已觉得困了。",
    "He had deep-set brown eyes.": "他拥有一双深邃的褐色眼睛。",
    "He had formerly been in the navy.": "他以前在海军服役。",
    "He had gone to see the preview of a play.": "他去看过一出戏的预演。",
    "He had rich, soft ebony hair.": "他曾有一头浓密、柔软的黑发。",
    "He had soap suds in his ears.": "...他两个耳朵里有肥皂泡沫。",
    "He had the deer in his sights now.": "他现在瞄准了那头鹿。",
    "He had to use all his powers of persuasion.": "他只好使出说服人的全部本领。",
    "He had undeniable charm.": "他具有不可否认的魅力。",
    "He had violent stomach pains.": "他有过剧烈的胃痛。",
    "He hammered the ball into the net.": "他一记猛射，将球踢进网。",
    "He has a good sense of humor.": "他很有幽默感。",
    "He has a good sense of the absurd.": "他对荒诞事物有较强的识别能力。",
    "He has a natural capacity to cooperate with others.": "他有与他人合作的天赋。",
    "He has a spotless record so far.": "他的操行记录至今无任何污点。",
    "He has a strong desire to travel the world.": "他非常渴望环游世界。",
    "He has already intimated to us his intention to retire.": "他已经向我们透露了他要退休的打算。",
    "He has always been a good citizen.": "他一直是一个好公民。",
    "He has always championed the cause of gay rights.": "他一直在为争取同性恋者的权利而斗争。",
    "He has an ambivalent attitude towards her.": "他对她怀着矛盾的心情。",
    "He has announced his intention to retire.": "他已经宣布他打算退休。",
    "He has approached his job with renewed vigour.": "他已带着重新焕发的活力投入了工作。",
    "He has become a legend in the annals of military history.": "他成了军事编年史上的一个传奇。",
    "He has been appointed to the chair of sociology.": "他受命任职社会学教授。",
    "He has been released from jail.": "他已从监狱里放出来了。",
    "He has been variously described as a hero, a genius and a bully.": "他被描述为英雄、天才、恶霸，不一而足。",
    "He has employed one of the UK's top lawyers to defend him.": "他请了英国一位顶尖律师为他辩护。",
    "He has found his ideal mate.": "他已经找到了理想的配偶。",
    "He has improved his ranking this season from 67th to 30th.": "本赛季他将自己的排名从第67位提高到了第30位。",
    "He has made progress in every aspect.": "他在各方面都有起色。",
    "He has no son to inherit his land.": "他没有儿子来继承他的土地。",
    "He has not yet learned how to be gracious in defeat.": "他还没有学会怎样豁达大度地面对失败。",
    "He has published a new bestseller.": "他出版了一本新的畅销书。",
    "He has swapped his hectic rock star's lifestyle for that of a country gentleman.": "他已放弃紧张忙碌的摇滚明星的生活，改做乡村绅士。",
    "He has terminal lung cancer.": "他患有晚期肺癌。",
    "He has the potential to become a world-class musician.": "他有潜力成为世界级的音乐家。",
    "He has the upbeat manner of an eternal optimist.": "他永远都持乐观主义者的那种快乐态度。",
    "He has worked as a diplomat in the U.S., Sudan and Saudi Arabia.": "他曾做过驻美国、苏丹和沙特阿拉伯的外交官。",
    "He hasn't got the know-how to run a farm.": "他没有经营一个农场的专门知识。",
    "He held her in a warm embrace.": "他热烈地拥抱着她。",
    "He held out a small bag tied with string.": "他递出一个用细绳系着的小包。",
    "He hid the letter in a drawer.": "他把信藏在抽屉里。",
    "He hides his head under his wing.": "他把头藏在翅膀下。",
    "He hit the nail squarely on the head with the hammer.": "他用锤子正对着钉子敲下去。",
    "He hoisted himself onto a high stool.": "他抬身坐上了一张高凳子。",
    "He inched his way through the narrow passage.": "他一点一点地穿过狭窄的通道。",
    "He introduced a project for slum clearance.": "他提出一个清除贫民窟的计划。",
    "He is a close ally of the president.": "他是总统的一位亲密盟友。",
    "He is a fanatical fan of Mozart.": "他是一名莫扎特音乐的狂热爱好者。",
    "He is a player without equal.": "他是个无与伦比的运动员。",
    "He is a scholar, a genuinely learned man.": "他是个学者，一个真正博学的人。",
    "He is a successful car dealer.": "他是一个成功的汽车经销商。",
    "He is a very careful typist.": "他是一个细心的打字员。",
    "He is a wonderful companion and we can talk for hours on end.": "他是个极好的伙伴，我们可以连续谈上几个小时。",
    "He is all talk and no deed.": "他光说空话，没有行动。",
    "He is always chewing gum.": "他总是在嚼口香糖。",
    "He is always perfectly proper in his behaviour.": "他的行为举止向来是无可挑剔的。",
    "He is an able, right-minded, and religious man.": "他是一个能干、正直、虔诚的人。",
    "He is an eligible bachelor in this city.": "他是这个城市里的黄金单身汉。",
    "He is an enthusiastic skier.": "他是个热情的滑雪爱好者。",
    "He is an honest man who never tells lies.": "他是个诚实的人，从不说谎。",
    "He is anxious that there should be no delay.": "他急切希望不会有任何延误。",
    "He is being treated at the London clinic.": "他正在伦敦一家私人诊所接受治疗。",
    "He is chargeable with a fault or neglect.": "他可能因过失或疏忽而被控告。",
    "He is generous with his time.": "他很愿意花时间帮助别人。",
    "He is good at arithmetic.": "他擅长算术。",
    "He is good at playing soccer.": "他很擅长踢足球。",
    "He is her elder by several years.": "他比她年长几岁。",
    "He is insanely jealous.": "他嫉妒得发疯。",
    "He is now an advanced worker.": "他如今成了先进工作者。",
    "He is painting a huge volcano.": "他正在画一座巨型火山。",
    "He is simply a freelancer with a passion for order.": "他只是一个热衷于秩序的自由职业者。",
    "He is worthy of all your adoration.": "他值得你倾慕。",
    "He jumped in; splash!": "他跳了进去；水花飞溅！",
    "He kept a tight grip on her arm.": "他紧紧握住她的胳膊。",
    "He knelt beside her and caught her hand in both of his.": "他跪在她旁边，双手握住她的手。",
    "He knew every corner of the old town.": "他熟悉这座古镇的每个角落。",
    "He knew how to win by craft and diplomacy what he could not gain by force.": "他擅长于通过计谋和外交手腕赢得他用武力无法得到的东西。",
    "He knew the game inside out.": "他对这个游戏了如指掌。",
    "He knows his way around the intricate maze of patent law.": "他通晓错综复杂的专利法。",
    "He landed in a psychiatric ward.": "他住进了精神病病房。",
    "He laughs loudly when I accuse him of fibbing.": "我指控他撒谎时，他笑得很大声。",
    "He leaves, determined to overthrow the doge.": "他带着推翻总督的决心离开。",
    "He left halfway through the ceremony.": "他在仪式进行到一半时离开了。",
    "He left the army and returned to civilian life.": "他从军队退了役，重新过上平民百姓的生活。",
    "He lived to the ripe old age of 91.": "他活到了91岁的高龄。",
    "He lives on the eighth floor.": "他住在八楼。",
    "He loaned the museum his entire collection.": "他把自己的全部收藏品都借给了博物馆。",
    "He looked affectionately at his niece.": "他慈爱地看着他的侄女。",
    "He looked at the design with the eye of an engineer.": "他以工程师的眼光审视这个设计。",
    "He looped the strap over his shoulder.": "他把带子绕了一个圈挎在肩上。",
    "He lost control of the car on the icy road.": "在结冰的路面上，他的车失控了。",
    "He lost his leg when he was ten, but learned to overcome his handicap.": "他10岁时失去了一条腿，但学会了战胜自己的残疾。",
    "He loved gossip and scandal.": "他喜欢闲话和流言蜚语。",
    "He loved his brother deeply.": "他深爱自己的哥哥。",
    "He loves science fiction in particular.": "他特别喜爱科幻小说。",
    "He lowballed the cost of the project in order to obtain federal funding.": "他为了得到联邦资助而故意压低项目的成本价格。",
    "He made a bow in the greeting.": "他鞠躬致意。",
    "He made a brief, unexpected appearance at the office.": "他在办公室短暂、出人意料地露了一面。",
    "He made a forced landing on a motorway.": "他迫降在了一条高速公路上。",
    "He made a fortune by selling tea.": "他靠卖茶发了财。",
    "He made a fortune on the stock market.": "他在股票市场发了大财。",
    "He made a small fortune in the property boom.": "他在房地产繁荣期发了一小笔财。",
    "He made a triumphal entry into the city.": "他作为胜利者进入那座城市。",
    "He made a very positive contribution to the success of the project.": "他对项目的成功贡献良多。",
    "He made an attempt to climb the mountain.": "他尝试攀登那座山。",
    "He made marks with a pencil.": "他用铅笔作了记号。",
    "He made substantial donations to charity.": "他做了大量的慈善捐赠。",
    "He majored in finance at university and is now working in a bank.": "他在大学时主修金融，现在在一家银行工作。",
    "He mimicked her southern accent.": "他滑稽地模仿她的南方口音。",
    "He mobilized public opinion all over the world against hydrogen-bomb tests.": "他动员起世界各地的舆论，反对氢弹试验。",
    "He moved from being a part-time tutor to being a lecturer in social history.": "他从一名兼职助教转变成了一名社会史讲师。",
    "He moves the cursor, clicks the mouse.": "他移动光标，点击鼠标。",
    "He muted the strings with his palm.": "他用手掌抹琴弦消音。",
    "He needs to learn to curb his temper.": "他得学着控制自己的脾气。",
    "He never seemed to need a shave.": "他似乎从不需要刮脸。",
    "He never spoke publicly about the affair.": "他从未公开地谈论过此事。",
    "He noted the latitude and longitude, then made a mark on the admiralty chart.": "他记下经度和纬度，然后在海图上作了标记。",
    "He often runs errands for his grandmother.": "他经常给他的祖母跑腿儿。",
    "He paid with a two-for-one coupon.": "他用一张买二送一优惠券结账。",
    "He picked out the ripest peach for me.": "他给我挑了个熟透了的桃子。",
    "He picked up his mug and blew off the steam.": "他端起杯子吹掉蒸汽。",
    "He plans to apply for a scholarship.": "他打算申请奖学金。",
    "He plans to install solar panels.": "他打算安装太阳能电池板。",
    "He played a prominent part in the campaign.": "他在这次运动中发挥了重要作用。",
    "He played a trump.": "他打了一张王牌。",
    "He plunked the package down on the desk.": "他把包裹砰地撂到桌子上。",
    "He points to the brightest stars and describes how to use them to navigate to the Bilma oasis in the eastern desert.": "他指着那些最明亮的星星，讲述怎么利用它们找到位于沙漠东部的比尔马绿洲。",
    "He praised her leadership during the crisis.": "他称赞了她在危机中的领导作用。",
    "He praised her role in the struggle against apartheid.": "他赞扬了她在反对种族隔离制的斗争中所起的作用。",
    "He prefers to worship in his own home.": "他更喜欢在自己的家里敬奉神明。",
    "He prized it beyond everything else.": "他爱惜这件东西胜过其他一切。",
    "He promised to support her come what may.": "他答应不管出现什么问题都支持她。",
    "He proved himself a worthy successor to the former Prime Minister.": "他证明了自己是前首相的称职继任者。",
    "He published his autobiography last autumn.": "他去年秋天出版了他的自传。",
    "He pulled on his sweater.": "他套上了毛衣。",
    "He put cheese on a cracker.": "他在一块饼干上放了奶酪。",
    "He put on a gaily coloured shirt.": "他穿上了一件色彩亮丽的衬衫。",
    "He put some jazz on the stereo.": "他用立体声音响播放了一点爵士乐。",
    "He quickly learned how to manipulate the controls of a plane.": "他很快学会了操作飞机的操纵装置。",
    "He quickly vacated the gym after the workout.": "锻炼完他很快离开了健身房。",
    "He raised a questioning eyebrow.": "他探询地扬起眉毛。",
    "He raised his head from the pillow.": "他从枕头上抬起头来。",
    "He ran away from home at the age of thirteen.": "他十三岁时离家出走。",
    "He ran the mile in less than four minutes.": "他用了不到四分钟就跑完一英里。",
    "He reached up to loosen the scarf around his neck.": "他伸出手松开围在脖子上的围巾。",
    "He read everything he could to learn about the world beyond his tiny hometown.": "为了了解小家乡以外的世界，他读遍了所有能读的书。",
    "He read the poem aloud.": "他朗读了这首诗。",
    "He refused to yield up his gun.": "他拒绝缴枪。",
    "He reordered two pairs of black leather shoes of the latest type.": "他又订购了两双最新款的黑色皮鞋。",
    "He represents a new breed of politician.": "他代表着新一类的政治家。",
    "He resigned as manager after eight years.": "八年后，他辞去了经理的职务。",
    "He retains a faith in human goodness.": "他依然相信人性的善。",
    "He returned after 40 years of exile.": "他流放40年后归来。",
    "He risked his life to save her.": "他冒着生命危险去救她。",
    "He rose to the rank of general.": "他升至将级军官。",
    "He rubbed his arms and stiff legs.": "他揉了揉他的两条胳膊和两条僵硬的腿。",
    "He ruled over a great empire.": "他统治着一个大帝国。",
    "He said he's game for a similar challenge next year.": "他说明年他敢尝试一次类似的挑战。",
    "He sank a 12-foot putt to win the match.": "他以一记12英尺的轻击入洞赢了比赛。",
    "He sat bashing away at his essay all day.": "他一整天都坐着不停地写文章。",
    "He sat with such regal dignity.": "他以王者之尊严就座。",
    "He saves us from the power of sin.": "他把我们从罪的权势中拯救出来。",
    "He saw life as a voyage of discovery.": "他把生命看作是一次探索未知世界的航行。",
    "He scanned the horizon for any sign of land.": "他仔细眺望地平线，找寻陆地的踪影。",
    "He scares teams to death with his pace and power.": "他的速度和力量把其他队吓破了胆。",
    "He seems to live off junk food.": "他好像靠吃垃圾食品为生。",
    "He served up a delicious meal.": "他端上一顿可口的饭菜。",
    "He shook his head tiredly.": "他厌倦地摇了摇头。",
    "He should be applauded for his courage.": "他应该因其勇气而受到称赞。",
    "He showed me the exact spot where he had asked her to marry him.": "他把他当时向她求婚的确切地点指给我看。",
    "He showed remarkable endurance throughout his illness.": "他在整个生病期间表现出非凡的忍耐力。",
    "He shows up in jeans and cowboy boots.": "他穿着牛仔裤和牛仔靴现身了。",
    "He smiled at them with gratitude.": "他向他们笑了笑表示谢意。",
    "He snapped a twig off a bush.": "他啪地从灌木上折下一小枝。",
    "He snapped the stick in half.": "他喀嚓一声把棍子折成两段。",
    "He sounded genuinely interested.": "听他的口气，他真的感兴趣。",
    "He sounded the car horn.": "他按响了汽车喇叭。",
    "He speaks fluent Italian.": "他说一口流利的意大利语。",
    "He specialized in criminal law.": "他专攻刑法。",
    "He spent two weeks at camp this summer.": "他今年夏天在度假营玩了两个星期。",
    "He spewed up on the pavement.": "他在人行道上吐了。",
    "He spit it out, saying it was awful.": "他吐了出来，说真难喝。",
    "He spoke with a Scots accent.": "他说话带苏格兰口音。",
    "He spoke with great passion.": "他激情洋溢地讲话。",
    "He squeezed her arm reassuringly.": "他安慰地捏了捏她的手臂。",
    "He stares vacantly along regimented rows of corrugated iron shacks encircled by a tall, concrete fence.": "他茫然地望着一排排被高高的混凝土栅栏包围着的波纹铁皮棚屋。",
    "He started a fast food chain.": "他开创了一家快餐连锁店。",
    "He started his career as a teacher.": "他最初的职业是教师。",
    "He stepped across the threshold.": "他迈过门槛。",
    "He stirred instant coffee into a mug of hot water.": "他将速溶咖啡搅入一大杯热水中。",
    "He strongly engaged the audience in his speech.": "他的演讲深深吸引了听众。",
    "He struck the table with his fist.": "他用拳头打桌子。",
    "He stuck a stamp on the envelope.": "他把一张邮票贴到信封上。",
    "He studied maths at college.": "他在大学里学过数学。",
    "He studied politics and economics at Yale.": "他曾在耶鲁大学学习政治学和经济学。",
    "He studies finance at the university.": "他在大学里学金融。",
    "He succeeded by dint of hard work.": "他靠艰苦的努力获得了成功。",
    "He survived the accident with no broken bones.": "他在事故中幸免于难，没有骨折。",
    "He swept her up into his arms.": "他一把将她抱进怀里。",
    "He swept the leaves up into a pile.": "他把树叶扫成一堆。",
    "He taught himself to play the violin.": "他自学拉小提琴。",
    "He tends to act on impulse.": "他往往凭一时冲动行事。",
    "He tends to exaggerate the difficulties.": "他往往夸大困难。",
    "He thanked her ceremoniously.": "他郑重其事地感谢了她。",
    "He thereby transformed an inefficient pump of limited use into a steam engine of a thousand uses.": "因此，他将应用范围有限且效率低的蒸汽泵改造成了应用范围广泛的蒸汽发动机。",
    "He threatens to dock her fee.": "他威胁要扣她的费用。",
    "He told the children to start moving clockwise around the room.": "他告诉孩子们在房间里开始按顺时针方向移动。",
    "He took a northbound trolley on State Street.": "他在州大街坐上了一辆北行的有轨电车。",
    "He took another slug of whisky.": "他又喝了一点威士忌。",
    "He took off his spectacles and rubbed frantically at the lens.": "他摘下眼镜慌乱地擦镜片。",
    "He took the first step to abolish slavery in America.": "他迈出了在美国废除奴隶制的第一步。",
    "He took up a 10-year lease on the house.": "他为这房子签了10年的租约。",
    "He tore off down the street.": "他沿大街飞奔。",
    "He transferred to UCLA after his freshman year.": "他读完大学一年级后，转学到加利福尼亚大学洛杉矶分校。",
    "He transforms the most ordinary subject into the sublime.": "经他一点化，极普通的题材也能变得令人叫绝。",
    "He traversed alone the whole continent of Africa from east to west.": "他独自一人从东到西横越整个非洲大陆。",
    "He tried to disguise his accent.": "他竭力掩饰自己的口音。",
    "He tried to recall the layout of the farmhouse.": "他想回忆那农舍的布局。",
    "He undertook to edit the text himself.": "他承诺亲自编辑正文。",
    "He unstrapped his knapsack, put it, with his stick, on the hedge-bank, and opened the gate.": "他解开背囊，连同棍子一起放在树篱坡上，打开了门。",
    "He used the occasion to announce further tax cuts.": "他利用这个机会宣布再次减税。",
    "He uttered a snorting laugh.": "他扑哧一声笑了。",
    "He values his independence.": "他珍惜他的独立自主。",
    "He walked from the court house a free man.": "他走出法庭，重获自由。",
    "He walked with a quick light step.": "他迈着轻快的步子走着。",
    "He wanted to be less dependent on his phone.": "他希望减少对手机的依赖。",
    "He wanted to fly a kite, too.": "他也想去放风筝。",
    "He wanted to make a sincere apology to Jimmy.": "他想向吉米真诚地道歉。",
    "He wanted to use computers to automate the process.": "他想用电脑来使流程自动化。",
    "He wants to use the water to irrigate barren desert land.": "他想用该水来灌溉贫瘠的沙漠土地。",
    "He warned that to negate the results of elections would only make things worse.": "他警告说否定选举结果只能使事态更加恶化。",
    "He was a beacon of hope for the younger generation.": "他是年轻一代的希望之灯。",
    "He was a carpenter by trade.": "他以木工为业。",
    "He was a generous self-sacrificing man.": "他是一个慷慨大方、勇于自我牺牲的人。",
    "He was a good friend, a dependable companion.": "他是个好朋友，一个可以信赖的同伴。",
    "He was a high-earning broker with money to burn.": "他是一个收入高得花不完的经纪人。",
    "He was a liar and a cheat.": "他是一个说谎的人，一个骗子。",
    "He was a painter and poet.": "他是一位画家兼诗人。",
    "He was a stockholder in a hotel corporation.": "他是一家酒店公司的股东。",
    "He was a very wealthy man who had traveled the world.": "他是个非常富有的人，曾经周游过世界。",
    "He was a writer of repute.": "他曾是一位颇有名望的作家。",
    "He was always optimistic, even when things were at their worst.": "他即使在情况最糟糕的时候也总是很乐观。",
    "He was an admirable chairman.": "他是位值得尊敬的主席。",
    "He was an excellent journalist and a very fine man.": "他是名优秀的记者，也是个品德很高尚的人。",
    "He was an experienced parachutist who had done over 150 jumps.": "他是个经验丰富的跳伞者，已经跳过150多次了。",
    "He was an intellectual, scholarly man.": "他是一个聪明博学的人。",
    "He was armed with a rifle.": "他配有一支步枪。",
    "He was born of a peasant family.": "他出生于一个农民家庭。",
    "He was born with a hearing defect.": "他天生听力就有缺陷。",
    "He was carrying a briefcase.": "他提着公文包。",
    "He was caught trying to flee the country.": "他试图逃离该国时被抓住了。",
    "He was convicted of fraud.": "他被判犯有诈骗罪。",
    "He was denounced as a foreign spy.": "有人告发他是外国间谍。",
    "He was dependable, straightforward, the boy next door.": "他是个可靠、坦率的邻家男孩儿。",
    "He was described by his seniors as a model officer.": "他被上级称为模范军官。",
    "He was determined to surpass the achievements of his older brothers.": "他决心超过他的几位哥哥的成就。",
    "He was disheartened by their hostile reaction.": "他被他们敌意的反应弄得灰心了。",
    "He was doing experiments in a gas discharge tube.": "他在一个气体放电管中进行实验。",
    "He was eager to get into politics.": "他渴望从政。",
    "He was effusive in his praise for the general.": "他对将军的赞美之情溢于言表。",
    "He was eulogized as a hero.": "他被赞誉为英雄。",
    "He was fouled inside the penalty area.": "在罚球区内对方队员对他犯规。",
    "He was found lying in a prone position.": "人们发现他俯卧着。",
    "He was gored by a bull.": "他被公牛顶伤。",
    "He was humming a familiar tune.": "他低声哼着一支熟悉的小曲。",
    "He was in the pub until closing time.": "他在酒馆里待到打烊。",
    "He was leaning nonchalantly against the wall.": "他漫不经心地斜倚着墙。",
    "He was loping across the sand toward Nancy.": "他正穿过沙滩轻快地向南希跑去。",
    "He was lying in bed, sound asleep.": "他正躺在床上，睡得很香。",
    "He was much loved by everyone.": "他深受大家的爱戴。",
    "He was mute, distant, and indifferent.": "他缄默无言，对人疏远而且冷漠。",
    "He was one of the first people to use high speed flash in bird photography.": "他是鸟类摄影中最先使用高速闪光灯的人之一。",
    "He was overtaken on the final lap.": "他在最后一圈被超过。",
    "He was passionate about all literature.": "他对所有文学作品都有热情。",
    "He was quite a skinny little boy.": "他是个骨瘦如柴的小男孩。",
    "He was refreshingly honest.": "他诚实得让人耳目一新。",
    "He was shown a photocopy of the certificate.": "给他看了证书的复印件。",
    "He was shown a red card for a rough tackle.": "他因为粗暴抢球而被红牌罚下。",
    "He was smoking a big cigar.": "他在抽一只大雪茄。",
    "He was so exhausted that he fell asleep at his desk.": "他太累了，竟伏在书桌上睡着了。",
    "He was so irresponsible that I decided to dismiss him.": "他如此不负责任，我决定解雇他。",
    "He was taken prisoner by rebel soldiers.": "他被叛军俘虏了。",
    "He was tall, lean and handsome.": "他长得瘦高而英俊。",
    "He was the last of the successful warrior kings of Toniná.": "他是托尼娜最后一位成功的武士国王。",
    "He was the most distinguished scholar in his field.": "他是这一领域成就最为卓著的学者。",
    "He was the senior serving naval officer.": "他曾是高级现役海军军官。",
    "He was the top student in physics.": "他是物理学尖子生。",
    "He was the victim of calumny.": "他曾是诽谤的受害者。",
    "He was therefore honourably received, and a special dwelling was assigned him.": "因此，他受到了隆重的接待，并且有一处专门的住所分配给了他。",
    "He was vain and bombastic.": "他既虚荣又浮夸。",
    "He was very good to me when I was ill.": "我生病时他对我关怀备至。",
    "He was very open in his attitudes about sex.": "他对性的态度很开放。",
    "He was very polite and very correct.": "他很有礼貌且举止得体。",
    "He was visiting professor of geology at the University of Georgia.": "他曾是佐治亚大学的地质学客座教授。",
    "He was voted most promising new director.": "他当选为最有前途的新导演。",
    "He was willing to make himself a servant of his art.": "他甘愿献身于自己的艺术。",
    "He was wiping his hands on an oily rag.": "他在一块油乎乎的抹布上擦着双手。",
    "He Wenna, a trampoline athlete, is my favorite sportswoman.": "何雯娜，蹦床运动员，是我最喜欢的女运动员。",
    "He went out to buy a packet of cigarettes.": "他出去买了一包香烟。",
    "He went to drama school on a scholarship.": "他靠奖学金上了戏剧学校。",
    "He whittled the piece of wood into a simple toy.": "他把那块木头削成了一个简易的玩具。",
    "He will come with his auntie.": "他将和他的姑妈一起来。",
    "He willed himself not to panic.": "他竭力让自己不要恐慌。",
    "He won the championship in great style.": "他赢得了冠军，尽显大将风度。",
    "He won't allow himself to fail.": "他不容许自己失败。",
    "He won't let it trouble his conscience.": "他不会让这件事搞得自己良心不安。",
    "He wore a belt with a large brass buckle.": "他系着一条缀有一颗大铜扣的皮带。",
    "He wore an overcoat over his suit.": "他在西服外面再加了一件大衣。",
    "He wore the garb of a scout.": "他穿了一身童子军的装束。",
    "He worked in the laundry at Oxford prison.": "他曾在牛津监狱的洗衣房工作。",
    "He would doubtless disapprove of what Kelly was doing.": "他不会赞同凯利做的事。",
    "He would keep his pledge to the utmost of his power.": "他将极力信守他的誓言。",
    "He wound the wool into a ball.": "他把毛线缠绕成一团。",
    "He'll try every trick in the book to stop you from winning.": "他将使尽浑身解数阻止你取胜。",
    "He's a brilliant young scientist.": "他是一个才华横溢的青年科学家。",
    "He's a cinch to win the race.": "这场比赛他必赢无疑。",
    "He's a fascinating person.": "他是个魅力十足的人。",
    "He's a hopeless case.": "他是无可救药了。",
    "He's a policeman. He's thirty-five years old. He's tall and cool.": "他是一名警察。他三十五岁。他又高又酷。",
    "He's a prime candidate for promotion.": "他是最有望获得晋升的人选。",
    "He's a shallow, disagreeable man.": "他是个浅薄、不友好的人。",
    "He's a staunch supporter of controls on government spending.": "他是政府开支控制的坚定支持者。",
    "He's a very persuasive talker.": "他是一个说话很有说服力的人。",
    "He's a very tense person.": "他是个神经非常紧张的人。",
    "He's a wily old fox.": "他是个诡计多端的老狐狸。",
    "He's an Olympic silver medallist.": "他是奥运会银牌得主。",
    "He's as stubborn as a mule.": "他像骡子一样倔。",
    "He's asking you to look at both sides of the case and come to a rational decision.": "他是在要求你看到问题的两面，然后做出理性的决定。",
    "He's decided to grow a beard.": "他已经决定蓄胡须。",
    "He's developed a real flair for management.": "他在管理方面已经变得很有一套。",
    "He's fractured his elbow.": "他肘部骨折。",
    "He's getting on for eighty.": "他近八十岁了。",
    "He's gone off with my passport.": "他拿走了我的护照。",
    "He's good at dealing with pressure.": "他善于应付压力。",
    "He's ignorant about modern technology.": "他对现代科技一无所知。",
    "He's in love with his work.": "他热爱自己的工作。",
    "He's known to be an outstanding physicist.": "他被公认为杰出的物理学家。",
    "He's mad keen on planes.": "他对飞机十分着迷。",
    "He's more than a coach, he's a friend.": "他不只是个教练，还是个朋友。",
    "He's no rube. He's a very smart guy.": "他可不是乡巴佬。他是个很聪明的家伙。",
    "He's one of my best friends.": "他是我最要好的朋友之一。",
    "He's over sixty.": "他六十多岁了。",
    "He's the best man for the job.": "他是担任这项工作的最佳人选。",
    "He's the image of his father.": "他酷似他的父亲。",
    "He's the one person I can trust.": "他是我唯一可以信赖的人。",
    "He's very competent in his work.": "他非常胜任自己的工作。",
    "He's very sick. He needs medication.": "他病得很重，需要药物治疗。",
    "Heavy snow has caused total chaos on the roads.": "大雪导致道路上交通一片混乱。",
    "Heidi was wild with joy and ran from side to side.": "海蒂欣喜若狂，从这一边跑到另一边。",
    "Helen is a very well-known novelist in Australia.": "海伦是澳大利亚著名的小说家。",
    "Helen sat upright in her chair.": "海伦笔直地坐在椅子上。",
    "Help the vulnerable to cook lunches.": "帮助弱势群体做午餐。",
    "Help yourself to more meat.": "请再多吃点肉。",
    "Help yourself to some more duck!": "请再吃点鸭肉吧！",
    "Her approval was of supreme importance.": "她的认可是极其重要的。",
    "Her bags are cute and useful.": "她的包既可爱又实用。",
    "Her blood was found to contain poison.": "她的血液中发现有毒素。",
    "Her blouse had come undone.": "她的衬衫扣松开了。",
    "Her brisk treatment of an almost taboo subject was a breath of fresh air.": "她对一个几乎是禁忌话题的干脆处理令人耳目一新。",
    "Her calm expression hid her inward panic.": "她平静的外表掩盖了内心的恐慌。",
    "Her carrot cake is divine.": "她的胡萝卜饼好吃极了。",
    "Her cheeks flamed with rage.": "她愤怒得两颊通红。",
    "Her claims seem credible to many.": "她的说法似乎在许多人看来是可信的。",
    "Her determination never wavered.": "她的决心从未动摇过。",
    "Her dress caught on a nail.": "她的连衣裙被钉子钩住了。",
    "Her duty was to produce an heir to the throne.": "她的任务就是生育王位继承人。",
    "Her ears pricked up at the sound of his name.": "一听到他的名字她的耳朵就立刻竖了起来。",
    "Her English is almost flawless.": "她的英语几乎无可挑剔。",
    "Her enthusiasm makes up for her lack of experience.": "她的热情弥补了她经验的不足。",
    "Her eyes are her most striking feature.": "她容貌中最引人注目的是她的双眼。",
    "Her eyes were cruel and hard.": "她目光冷酷。",
    "Her eyes were wild with terror.": "她的眼睛里充满了恐惧。",
    "Her eyes widened in surprise.": "她惊讶地睁大了眼睛。",
    "Her eyesight is failing.": "她的视力日渐衰退。",
    "Her fate intertwined with his.": "她的命运与他的交织在一起。",
    "Her father cleaned his glasses with a paper napkin.": "她父亲用一张餐巾纸擦他的眼镜。",
    "Her first defeat was an early lesson in humility.": "她的第一次失败使她很早便懂得了谦逊。",
    "Her goodness shone through.": "她显然非常善良。",
    "Her grandchildren keep her young.": "她的孙子孙女让她保持年轻。",
    "Her granddaughter loved it.": "她的孙女很喜欢。",
    "Her hair was tied back in a neat bow.": "她的头发扎在脑后打了个整齐的蝴蝶结。",
    "Her hands-on examples make her book a truly interactive read.": "她亲身实践的例子使她的书成为真正互动的读物。",
    "Her heart jolted when she saw him.": "她看到他时心里咯噔一下子。",
    "Her hobbies include music and painting.": "她的爱好包括音乐和绘画。",
    "Her house is scrupulously clean.": "她的家干干净净，纤尘不染。",
    "Her image is engraved upon my heart.": "她的形象铭刻在我的心中。",
    "Her kind words brought me great comfort.": "她温暖的话语给了我很大的安慰。",
    "Her kitchen was kept immaculate.": "她的厨房保持得一尘不染。",
    "Her maid locked the case in the safe.": "她的女仆把那盒子锁进了保险箱。",
    "Her mother enrolled her in acting classes.": "她母亲给她报了表演班。",
    "Her mother was there, trying to put a curtain rod up over the little window.": "她妈妈在那儿，正试着给小窗上安一根挂帘杆。",
    "Her mother's very sick.": "她母亲病得很厉害。",
    "Her new job suits her to a T.": "她的新工作对她再合适不过了。",
    "Her new series is a smash hit.": "她的新系列节目极为成功，引起轰动。",
    "Her new series is compulsive viewing.": "她的新系列节目引人入胜。",
    "Her normally shy son had come out of his shell.": "她那平时害羞的儿子已经开始活跃起来了。",
    "Her novels poke fun at the upper class.": "她的小说嘲弄上流社会。",
    "Her performance was mesmerizing.": "她的表演让人入迷。",
    "Her quick action saved the child's life.": "她行动迅速，救了小孩的命。",
    "Her rather tough and worldly exterior hides a very soft and sensitive heart.": "她那相当坚强而世故的外表下掩藏着一颗非常柔软敏感的心。",
    "Her second marriage was likewise unhappy.": "她的第二次婚姻也不幸福。",
    "Her silence seemed to imply that she disagreed.": "她的沉默似乎暗示她并不同意。",
    "Her skin was as smooth as silk.": "她的皮肤像丝绸一样光滑。",
    "Her smile illuminated her entire being.": "微笑使她整个人神采奕奕。",
    "Her sole aim is personal aggrandizement.": "她唯一的目的就是扩大个人权势。",
    "Her speech made a profound impact on everyone.": "她的讲话对每个人都有深远的影响。",
    "Her story touched us all deeply.": "她的故事使我们大家深受感动。",
    "Her telephone number differs from mine by one digit.": "她的电话号码跟我的差一个数字。",
    "Her throat felt dry and constricted.": "她感到喉咙发干发紧。",
    "Her tiny hands gently touched my face.": "她的小手轻轻地触摸我的脸。",
    "Her voice dropped to a whisper.": "她压低声音小声说话。",
    "Her voice shook with emotion.": "她激动得声音颤抖。",
    "Her writings have extraordinary depth and solidity.": "她写的东西立意极深，内容特别充实。",
    "Her youngest child is at nursery now.": "她最小的孩子现在上托儿所。",
    "Herbalism had become an all but extinct skill in the Western world.": "草药医术在西方世界几乎已成了一项绝迹的技术。",
    "Here are some live links to other aviation-related web pages.": "这是另外一些与航空有关网页的有效链接。",
    "Here is a clip from her latest movie.": "这是她最新电影的片段。",
    "Here the poor greatly outnumber the wealthy.": "在这里，穷人的数量远远超过富人。",
    "Here we reach the nub of the argument.": "现在我们谈到了争论的关键部分。",
    "Here, I'll lend you my pen.": "喏，我把钢笔借给你。",
    "Here, let me carry that for you.": "来，让我帮你搬吧。",
    "Here, we live in harmony with nature.": "在这里，我们与自然和谐而居。",
    "Here's a five dollar bill—please keep the change.": "这是一张五元的钞票—零钱就不用找了。",
    "Hereditary hyperekplexia is also called startle disease.": "遗传性过度惊骇也被称为惊吓病。",
    "Hey! Nice to meet you.": "嘿，很高兴认识你。",
    "HGTV has seriously changed how people view real estate.": "美国家园频道已经深刻改变了人们对房地产的看法。",
    "Hi, this is Maria.": "你好，我是玛丽亚。",
    "Hilda let out a scream.": "希尔达发出了一声尖叫。",
    "Hines slowly masticated a shrimp.": "海恩斯慢慢地咀嚼着一只虾。",
    "His action is indicative of growing concern about the shortage of skilled labour.": "他的行为显示对于熟练工人短缺现象的日益关注。",
    "His analysis was really penetrating.": "他的分析真是入木三分。",
    "His angry glance said it all.": "他那愤愤的一瞥就道出了一切。",
    "His arm was a rapid blur of movement as he struck.": "他出击时胳膊快速一晃，令人眼花缭乱。",
    "His arm was draped casually around her shoulders.": "他随意地将手臂搭在她的双肩上。",
    "His behaviour was becoming increasingly irrational.": "他的行为正变得愈加非理性。",
    "His boat is an eighteen-footer.": "他的小船长十八英尺。",
    "His book, I must add, is a masterpiece.": "他的书，我必须补充一点，是一部杰作。",
    "His books have gained in popularity in recent years.": "近年来他的书越来越受欢迎。",
    "His bright eyes sparkled.": "他明亮的双眼炯炯有神。",
    "His calm response dissolved her anger.": "他平静的回答化解了她的怒气。",
    "His career is now at its zenith.": "他的事业现在正处于巅峰时期。",
    "His chin rested on his hands.": "他双手托着下巴。",
    "His church became a sanctuary for thousands of people who fled the civil war.": "他的教堂成了数千逃避内战的人们的一个避难所。",
    "His confidence is still sky-high.": "他依旧信心十足。",
    "His contract is coming up for renewal.": "他的合同快到续订期了。",
    "His department will merge with mine.": "他的部门将和我的合并。",
    "His engaging personality made him popular with his peers.": "他迷人的个性使他很受同龄人欢迎。",
    "His enthusiasm was in no way flagging.": "他的热情丝毫没有减退。",
    "His erudition was apparently endless.": "他显然学识渊博。",
    "His experience abroad provides a wider perspective on the problem.": "他在国外的经历使他以更广阔的视角看待这个问题。",
    "His expression changed from amazement to joy.": "他的表情由惊变喜。",
    "His face burned with shame.": "他的脸因羞愧而发烫。",
    "His family insisted he should be given a proper burial.": "他的家人坚持要为他举行适当的葬礼。",
    "His favourite pastime is golf.": "他最喜欢的消遣是打高尔夫。",
    "His formal schooling continued erratically until he reached the age of eleven.": "他的正式学校教育断断续续地持续到了他11岁时。",
    "His grandchild is a naughty boy.": "他的孙子是个淘气的男孩。",
    "His greatest innovation was the use of interchangeable parts.": "他最伟大的创新是使用了可互换部件。",
    "His gruff exterior concealed one of the kindest hearts.": "他不友好的外表下藏着一颗最善良的心。",
    "His guess was spot on.": "他的猜测完全正确。",
    "His hair was as white as snow.": "他头发雪白。",
    "His hair waves naturally.": "他天生一头鬈发。",
    "His heart lifted at the sight of her.": "他一看见她心里就高兴起来了。",
    "His help can prove invaluable.": "他的帮助是无价的。",
    "His illness had not stunted his creativity.": "疾病没有扼杀他的创造力。",
    "His income is double hers.": "他的收入是她的两倍。",
    "His integrity was unchallenged.": "他的诚实正直未受到过质疑。",
    "His landlord doubled the rent.": "他的房东把房租提高了一倍。",
    "His latest book sold a million copies.": "他最新的书卖出了一百万册。",
    "His latest novel is a humdinger.": "他最新的一部小说棒极了。",
    "His leg was getting better.": "他的腿在渐渐恢复。",
    "His level-headed approach suggests he will do what is necessary.": "他的冷静态度表明他会采取必要的行动。",
    "His linguistic ability served him well in his chosen profession.": "他的语言能力对他所选择的职业大有帮助。",
    "His mind is as sharp as ever.": "他思维敏锐，一如既往。",
    "His mind still seemed clear and his hearing was excellent.": "他的头脑看来依然清醒，而且听力极好。",
    "His modesty does him credit, for the food he produces speaks for itself.": "他的谦虚为他赢得了信誉，他生产的食品就是最好的证明。",
    "His music is sheer delight.": "他的音乐是纯粹的快乐。",
    "His name was invoked as a symbol of the revolution.": "他的名字被提出作为那次革命的象征。",
    "His only thought was to keep the boy from harm.": "他一心想的就是不要让这男孩受到伤害。",
    "His paintings became more lyrical.": "他的画变得更有诗意。",
    "His paintings had a strong influence on me as a student.": "我当学生时，他的画对我产生过强烈的影响。",
    "His parents tried to discourage him from being an actor.": "他的父母试图阻止他去当演员。",
    "His presence had a calming influence.": "有他在场对大家的情绪起到了稳定作用。",
    "His quality of life has improved dramatically since the operation.": "手术后他的生活质量大大改善了。",
    "His quest for perfection is relentless.": "他对完美的追求是不懈的。",
    "His reply dumbfounded me.": "他的回答使我哑然。",
    "His reputation is without a blemish.": "他的名誉可说是白璧无瑕。",
    "His research is for the betterment of mankind.": "他的研究是为了人类生活的改善。",
    "His revolutionary work in linguistics has aroused intense scholarly interest.": "他在语言学方面的革命性著作引起了强烈的学术兴趣。",
    "His shirt and pants were made of coarse fabric.": "他的衬衣和裤子由粗糙的布料做成。",
    "His skin is clear and smooth.": "他的皮肤光洁滑润。",
    "His spelling is very bad.": "他的拼写能力很差。",
    "His stories usually have a happy ending.": "他的故事通常有一个美满的结局。",
    "His story inspired many young people.": "他的故事激励了许多年轻人。",
    "His success was beyond belief since his competitor was so experienced.": "他的成功令人难以置信，因为他的对手非常有经验。",
    'His summary is plain: "Dietary diversification is critical to the future of humanity."': "他的总结很直白：“饮食多样化对人类的未来至关重要。”",
    "His telescopic observations are justly immortal.": "伽利略用望远镜所作的观察确实是不朽的。",
    "His theory was inapplicable to many underdeveloped economies.": "他的理论不适用于许多不发达的经济体。",
    "His van allegedly struck the two as they were crossing a street.": "据称，他的货车在这两个人过马路时撞上了他们。",
    "His virtue is patience.": "他的美德就是耐心。",
    "His vocation coincides with his avocation.": "他的职业同他的爱好完全一致。",
    "His voice was low and urgent.": "他的声音低沉而急切。",
    "His wallet had been rifled.": "他的钱包被偷了。",
    "His work is considered the acme of cinematic art.": "他的作品被认为是电影艺术的巅峰。",
    "Honesty is an important part of a person's character.": "诚实是一个人品格的重要组成部分。",
    "Honeybees use one of the most sophisticated communication systems of any insect.": "蜜蜂所使用的交流系统是昆虫中最复杂的之一。",
    "Hook itched to do it, but it seemed too brutal.": "胡克很想这么做，但似乎太残忍了。",
    "Hot and cold food is available in the cafeteria.": "自助餐厅有冷热食物供应。",
    "Hot baths are my favourite luxury.": "热水浴是我钟爱而难得的享受。",
    "Houses in the neighbourhood of Paris are extremely expensive.": "巴黎附近一带的住房极其昂贵。",
    "Houses which overlook the lake cost more.": "俯瞰湖泊的房子要价高些。",
    "How about a video blog, or a podcast?": "不如尝试一下视频博客，或者播客？",
    "How can companies downsize ethically?": "公司怎样才能人道地裁员？",
    "How can they justify paying such huge salaries?": "他们怎能证明付这么大笔薪金是正当的呢？",
    "How can we attract more visitors to our website?": "我们如何才能吸引更多人访问我们的网站呢？",
    "How can we resolve this apparent contradiction?": "我们怎样才能解决这个明显的矛盾呢？",
    "How did they diagnose you?": "他们怎么给你诊断的？",
    "How did you learn to bake cakes?": "你是怎么学会烤蛋糕的？",
    "How did you split your lip?": "你怎么把嘴唇划破了？",
    "How do children acquire the skills needed for the 21st century?": "孩子们如何获得21世纪所需的技能？",
    "How do we compute this formula?": "我们该怎样计算这个式子呢？",
    "How do we cultivate positive emotions?": "我们该如何培养积极的情感呢？",
    "How do we pollute the water?": "我们是怎么对水造成污染的呢？",
    "How do we situate Christianity in the context of modern physics and psychology?": "我们如何将基督教置于现代物理学和心理学的背景中呢？",
    "How do you specify what you want?": "你怎样具体指明你想要什么？",
    "How do you spell your surname?": "你的姓怎么拼？",
    "How does one characterize Benjamin Franklin?": "怎么描绘本杰明·富兰克林（Benjamin Franklin）呢？",
    "How does this verb conjugate?": "这个动词有哪些词形变化？",
    "How does what you do, what you consume, and how you live, impact the environment?": "你做的事情、你消费的东西、你生活的方式，如何影响着环境？",
    "How far back can you trace your family tree?": "你的家谱可以追溯到多少代？",
    "How it will shine this evening!": "今晚它一定会大放光芒的！",
    "How long does it take to qualify?": "需要多长时间才能取得资格？",
    "How long is the tunnel?": "这隧道有多长？",
    "How long will I have to wait?": "我要等多久？",
    "How many people does the company employ?": "这个公司雇用了多少人？",
    "How much memory does the program occupy?": "这个程序占用多少内存？",
    "How often do you show this trait?": "你多久会展现出这种特质一次？",
    "How powerful China is today!": "中国今天是如此强大！",
    "How shall we divide up the work?": "我们怎么分工呢？",
    "How time flies! After the party, maybe it's time to say goodbye to junior high.": "时间过得真快！聚会结束后，也许是时候和初中生活告别了。",
    "How would you quantify it?": "你如何量化它？",
    "Howard is a talented pianist.": "霍华德是一名有天赋的钢琴家。",
    "However, they managed to keep this room friendly and intimate.": "然而，他们设法使这个房间保持一种友好和亲密的氛围。",
    "However, this pattern of behavior predicts increases in marital satisfaction over time.": "然而，这种行为模式预示着婚姻满意度会随着时间的推移而提高。",
    'Huck said: "Do they always bury it as deep as this?"': "哈克说：“他们总是埋得这么深吗？”",
    "Huge palaces were built by slave labour.": "宏伟的宫殿是奴隶建成的。",
    "Huge waves lashed the shore.": "巨浪拍打着海岸。",
    "Human life must always be sacred.": "人的生命在任何时候都必须得到尊重。",
    "Human longevity runs in families.": "人类长寿是有遗传的。",
    "Humans also threaten carnivorous plants in other ways.": "人类还以其他方式对食肉植物产生威胁。",
    "Humans take in oxygen and breathe out carbon dioxide.": "人吸入氧气，呼出二氧化碳。",
    "I actually care much more about her loyal and innocent heart.": "事实上，我更在乎的是她那颗忠诚又单纯的心。",
    "I admire her coolness under pressure.": "我佩服她在压力下能保持冷静。",
    "I admire his thoroughness.": "我钦佩他办事认真仔细。",
    "I adopted a positive outlook on life.": "我选择了一种积极的人生观。",
    "I allowed myself to acknowledge my true feelings.": "我愿意承认自己的真实感情。",
    "I always confuse my left with my right.": "我总是混淆左右。",
    "I always read her column in the local paper.": "我一直读她在当地报纸上的专栏文章。",
    "I am a family man with a mortgage.": "我是个有家室的人，还有住房按揭要还。",
    "I am a seeker after truth.": "我是一名真理的追求者。",
    "I am an Olympic volunteer.": "我是一位奥运志愿者。",
    "I am certain that he will keep his promise.": "我确信他会信守承诺。",
    "I am clear about the usage of this word at last.": "这个词的用法我算是弄明白了。",
    "I am convinced of her innocence.": "我坚信她是清白无辜的。",
    "I am delighted to make your acquaintance, Mrs Baker.": "贝克太太，我很高兴与您相识。",
    "I am familiar with this song.": "我很熟悉这首歌。",
    "I am not a stranger in paradise.": "我不是天堂里的陌生人。",
    "I am planning a 25th birthday party for my nephew.": "我正在为侄子筹划他25岁的生日聚会。",
    "I am proud because I am Chinese!": "我自豪，因为我是中国人！",
    "I am sorry if I disturbed you.": "很抱歉，打搅您了。",
    "I appeal to all like-minded people to support me.": "我呼吁所有志同道合的人来支持我。",
    "I applaud you for being yourself.": "我为你能做自己而喝彩。",
    "I applied for the post more in hope than expectation.": "我申请这个职位是希望多于期待。",
    "I asked her if she would allow me to interview her, and she readily agreed.": "我问她是否允许我采访她，她欣然同意了。",
    "I attach a copy of my notes for your information.": "我附上笔记一份供你参考。",
    "I awoke feeling rested and refreshed.": "我睡醒后感觉精力充沛，神清气爽。",
    "I bade all my friends farewell.": "我告别了所有的朋友。",
    "I bake, just as a hobby.": "我烘焙，只是作为一种爱好。",
    "I baked a batch of cookies.": "我烤了一批小甜饼。",
    "I bathe every day.": "我每天洗澡。",
    "I believe in education for its own sake.": "我相信教育本身就是有价值的。",
    "I believe in myself!": "我相信我自己！",
    "I believe that knowledge is power.": "我相信知识就是力量。",
    "I believe the key to success is willpower.": "我相信成功的关键是意志力。",
    "I believe this treaty will pave the way to peace in Europe.": "我相信这个条约将为欧洲的和平铺平道路。",
    "I bet there are people in this room who know the lyrics to over 1,000 songs.": "我敢打赌，在座的各位一定有人知道1000多首歌的歌词。",
    "I bid my old friend farewell at Yellow Crane Tower for his journey to Yangzhou.": "我在黄鹤楼告别了我即将去扬州的老朋友。",
    "I bless you on this special holiday!": "在这个特殊的节日里我祝福你！",
    "I bolted the door the instant I saw the bat.": "我一看到那只蝙蝠就把门闩上了。",
    "I bought some new clothes for the trip.": "我为这次旅行买了一些新衣服。",
    "I bought the camera second-hand.": "我买的这架照相机是二手货。",
    "I breathed a sigh of relief.": "我安心地松了一口气。",
    "I brew my own beer.": "我酿造自己的啤酒。",
    "I burned myself on the stove.": "我被炉子烫了。",
    "I can probably make the time to see them.": "我大概能腾出时间去看望他们。",
    "I can put up with minor inconveniences.": "我能忍受些小的不便。",
    "I can't afford a new car right now.": "我现在买不起新车。",
    "I can't come out tonight. I have to revise.": "我今晚不能出去。我得复习。",
    "I can't get a dial tone on this phone.": "我在这部电话上听不到拨号音。",
    "I can't promise anything, but I'll do what I can.": "我不能许诺什么，但会尽力而为。",
    "I can't say that I have any particular preference.": "我说不出自己有什么特别偏好。",
    "I can't tell one twin from the other.": "我分不出双胞胎中谁是谁。",
    "I care a lot about you.": "我非常在乎你。",
    "I chose boxing because it is my favourite sport.": "我选择了拳击，因为那是我最喜爱的运动。",
    "I cleaned the mud off my shoes.": "我刷掉了鞋子上的泥。",
    "I collect shells and interesting seaside items.": "我收集贝壳以及海边有趣的东西。",
    "I congratulate you.": "我祝贺你。",
    "I could barely hear above the roar of traffic.": "过往车辆的轰鸣声使我几乎什么也听不见。",
    "I could hardly believe my luck when he said yes.": "听他说行，我几乎不敢相信自己会这么走运。",
    "I could hear the whispering of the sea.": "我听见大海在轻声诉说。",
    "I could never part with this ring.": "我永远也不摘掉这枚戒指。",
    "I could never stomach the cruelty involved in the wounding of animals.": "我永远无法忍受伤害动物的残暴行为。",
    "I couldn't make head nor tail of the damn film.": "我压根儿看不懂这部该死的电影。",
    "I declare this bridge open.": "我宣布大桥正式启用。",
    "I detest those who deceive me.": "我厌恶那些欺骗我的人。",
    "I didn't have a ready answer for this dilemma.": "我没有现成的答案来解决这个进退两难的问题。",
    "I didn't mean to hurt you.": "我不是有意要伤害你。",
    "I do not think he is considering Emma's welfare.": "我认为他没有考虑到艾玛的幸福。",
    "I do not wish to complicate the task more than is necessary.": "我不想使这项任务不必要地复杂化。",
    "I do yoga twice a week.": "我一周做两次瑜伽。",
    "I don't altogether agree with you.": "我不完全同意你的意见。",
    "I don't approve of violence in any shape or form.": "我不赞成任何形式的暴力行为。",
    "I don't condone violence in any shape or form.": "我决不容忍任何形式的暴力。",
    "I don't have a bank account.": "我没有银行账户。",
    "I don't know how to pronounce this word.": "我不知道这个单词怎么发音。",
    "I don't know how you tolerate that noise!": "我不知道你怎么能忍受那样的噪音！",
    "I don't want there to be any misunderstanding.": "我不希望有任何误解。",
    "I don't want to put you to a lot of trouble.": "我不想给你添很多的麻烦。",
    "I dream of being a goalkeeper.": "我梦想成为一名守门员。",
    "I dream that my son will attend college.": "我梦想着我的儿子将来能上大学。",
    "I drove out of the gates, past the keeper's lodge.": "我开车出了大门，经过看门人的门房。",
    "I drove out to give him a jumpstart because his battery was dead.": "我把车开出来帮他做借电启动，因为他的电池没电了。",
    "I enclose the two plans for comparison.": "兹附上两份计划以供比较。",
    "I enjoy playing basketball.": "我喜欢打篮球。",
    "I enjoyed this film immensely.": "我非常喜欢这部电影。",
    "I envy you having such a close family.": "我羡慕你有这么一个亲密的家庭。",
    "I exulted and wept for joy.": "我欢欣鼓舞，流下了快乐的泪水。",
    "I feel a stirring of curiosity.": "我开始产生好奇心。",
    "I feel happy everyday!": "我每天都开开心心！",
    "I feel heartened by her progress.": "她的进步让我感到振奋。",
    "I feel I should resign.": "我认为我应该辞职。",
    "I feel much more reassured when I've had a physical exam.": "我做完身体检查后觉得放心多了。",
    "I felt a tug at my sleeve.": "我觉得有人用力拽了一下我的袖子。",
    "I felt duty-bound to help him.": "我觉得帮助他责无旁贷。",
    "I felt exalted and newly alive.": "我感到兴高采烈，充满新的活力。",
    "I felt I was no longer being treated as a person but as a statistic.": "我感觉我不再被看作人，而被看作一个统计数字了。",
    "I felt I'd made an incredible discovery.": "我感到自己有了一个惊人的发现。",
    "I felt proud of his efforts.": "我为他的努力感到自豪。",
    "I finally managed to obtain a copy of the report.": "我终于设法弄到了这份报告的一个副本。",
    "I firmly believe that my experience is adequate to take up this job.": "我坚信我的经验足够让我从事这份工作。",
    "I fondly remember my first job as a reporter.": "我深深地记得我初次工作当记者的情景。",
    "I forbid him to do that.": "我禁止他做那个。",
    "I forbore to comment on this.": "我不欲评论它",
    "I found that there were these rings in every specimen except for the smallest.": "我发现这些环在所有的标本中都存在，最小的除外。",
    "I gave her my unqualified support.": "我全力支持她。",
    "I gave him some brandy to ease the pain.": "我给了他一些白兰地以减轻疼痛。",
    "I gave the barber a tip.": "我给了理发师小费。",
    "I gave the plants a quick spray.": "我给这些花草略微喷了喷水。",
    "I generally take in a show when I'm in New York.": "我每次去纽约通常总会看一场演出。",
    "I give it a polish now and again.": "我不时把它擦亮。",
    "I go bowling for relaxation.": "我玩保龄球放松自己。",
    "I got a ding in my rear fender.": "我汽车后面的挡泥板撞瘪了一处。",
    "I got a kick out of seeing my name in print.": "看到我的名字被印成铅字，我感到非常兴奋。",
    "I got in the habit of going around with bare feet.": "我养成了打赤脚的习惯。",
    "I got the job on the strength of your recommendation.": "由于您的推荐，我得到了那份工作。",
    "I grasped the opportunity to work abroad.": "我毫不犹豫地抓住了去国外工作的机会。",
    "I grazed my knee when I fell.": "我摔了一跤，把膝盖擦破了。",
    "I had a hunch (that) you'd be back.": "我有预感你会回来。",
    "I had a peculiar feeling we'd met before.": "我有一种奇怪的感觉，觉得我们以前见过面。",
    "I had a persistent cough for over a month.": "我持续咳嗽已经一个多月了。",
    "I had a thirst to prove myself when I was elected monitor.": "当我被选为班长时，我有一股想要证明自己的欲望。",
    "I had butterflies in my stomach.": "我心里七上八下的。",
    "I had no idea you were a marvelous writer.": "我真不知道原来你是一位了不起的作家。",
    "I had to sleep on the sofa.": "我只得睡在沙发上。",
    "I hated the label 'housewife'.": "我不喜欢“家庭主妇”这个称谓。",
    "I have a bowl of cereal every morning.": "我每天早上吃一碗麦片粥。",
    "I have always loved reading.": "我一直很喜欢读书。",
    "I have found a new gymnasium.": "我找到了一个新的健身房。",
    "I have great faith in you—I know you'll do well.": "我对你有信心—我知道你会干好的。",
    "I have grown very fond of Alec.": "我已变得很喜欢亚力克。",
    "I have no doubt that she will succeed.": "我毫不怀疑她会成功。",
    "I have nothing but praise for the police.": "我对警察只有赞扬。",
    "I have schooled myself to remain calm under pressure.": "我练就一副在压力之下保持镇静的本领。",
    "I have spent a considerable portion of my life here.": "我已在这里度过了一生中的大部分时光。",
    "I have spent my life getting to know diverse literatures of different epochs.": "我花费一生时间来逐渐了解不同时代形形色色的文学。",
    "I have ten little paper rabbits.": "我有十只小纸兔。",
    "I have the greatest respect for your brother.": "我非常尊敬你的哥哥。",
    "I have the number of a really good, affordable computer repair shop at home.": "我手头存有一家口碑很好、收费亲民的电脑维修店的联系方式。",
    "I have to dash now.": "我现在得赶紧走了。",
    "I have to go to the dentist tomorrow.": "我明天得去看牙医。",
    "I have to say in her defence that she knew nothing about it beforehand.": "我得为她说句话，她事先并不知道此事。",
    "I haven't reached seventeen.": "我还不到十七岁。",
    "I hear they are going to build a new school there.": "我听说他们要在那里建一所新学校。",
    "I heard the tent rip.": "我听到了帐篷撕裂的声音。",
    "I hereby reserve my judgment.": "我特此保留我的意见。",
    "I hide the eraser in her boot.": "我把橡皮擦藏进了她的靴子里。",
    "I hope (that) you're okay.": "我希望你平安无事。",
    "I hope my invention goes well.": "我希望我的发明很顺利。",
    "I hope this will reinforce Indonesian determination to deal with this kind of threat.": "我希望这会加强印度尼西亚对付这类威胁的决心。",
    "I hope you could clarify a few things for me.": "我希望你能帮我澄清几件事。",
    "I incline to the view that we should take no action at this stage.": "我倾向于认为我们在这个阶段不应采取行动。",
    "I insist on paying for the damage.": "我坚持要赔偿损失。",
    "I jumped back and fell on my ass.": "我往后一跳，摔了个屁股墩。",
    "I just cannot comprehend your attitude.": "我就是不能理解你的态度。",
    "I know how to sew a button on.": "我知道怎么缝上扣子。",
    "I know I can rely on you to sort it out.": "我知道我可以信赖你来处理此事。",
    "I know I can trust her in any circumstance.": "我知道我在任何情况下都能信任她。",
    "I learnt that the house had formerly been an inn.": "我得知这座房子以前是家客栈。",
    "I left the island with a light heart.": "我怀着愉快的心情离开了那个小岛。",
    "I like it when she reads to us.": "我很喜欢她读书给我们听。",
    "I like my bread sliced thin.": "我喜欢吃切成薄片的面包。",
    "I like the canteen very much!": "我太喜欢这个食堂了！",
    "I like the freshness of his approach to the problem.": "我喜欢他对这个问题新颖的处理方法。",
    "I like the pop you get when you pull out a cork.": "我喜欢你拔出瓶塞时弄出的那“砰”的一声。",
    "I like to go for a jog after work.": "我喜欢在下班后慢跑锻炼。",
    "I like to hop from channel to channel when I watch TV.": "我看电视时喜欢不断地转换频道。",
    "I live with my granddad in central London.": "我和爷爷住在伦敦市中心。",
    "I love chicken wings so much.": "我真的很喜欢吃鸡翅。",
    "I love pearl milk tea!": "我爱珍珠奶茶！",
    "I love Rome, especially in the spring.": "我喜爱罗马，尤其是春天的罗马。",
    "I made a full-size cardboard model.": "我做了一个和原物一样大小的硬纸板模型。",
    "I made a model out of paper and glue.": "我用纸和胶水做了一个模型。",
    "I made it clear right from the outset that I disapproved.": "从一开始我就明确地说我不赞成。",
    "I made it especially for you.": "这是我特地为你做的。",
    "I made the classic mistake of clapping in a pause in the music!": "我在乐曲演奏暂停的间歇鼓起掌来，真是大错特错！",
    "I managed to find a parking space.": "我终于找到了一个停车位。",
    "I managed to swim to safety.": "我设法游到安全处。",
    "I mean a cockroach might be seen as being harmful because we consider them dirty, disgusting, revolting insects.": "我的意思是蟑螂看起来可能是有害的，因为我们觉得它们是肮脏、恶心、令人厌恶的昆虫。",
    "I met her in the lobby of the museum.": "我在博物馆大厅遇到了她。",
    "I met his steady gaze.": "我迎向他凝视的目光。",
    "I might be accused of being partial.": "我可能会被人指责是偏袒的。",
    "I miss him terribly.": "我非常思念他。",
    "I miss my family very much.": "我很想念我的家人。",
    "I miss thee, beloved father.": "亲爱的父亲，我想念您。",
    "I miss you so much already though I haven't even left yet!": "尽管还不曾离开，我已经很想你了！",
    "I mow the lawn every week in summer.": "夏天我每周都要修剪草坪。",
    "I must admit I am impressed.": "我得承认我很佩服。",
    "I must crave your pardon.": "我必须恳求您原谅。",
    "I must telephone my parents.": "我一定要给父母打个电话。",
    "I must thank you for being so kind to me.": "真要感谢您对我这么好。",
    "I need absolute silence when I'm working.": "我工作时需要绝对的安静。",
    "I need the conditioner.": "我需要护发素。",
    "I need to work on my swing.": "我需要改进我的挥杆动作。",
    "I never forget a face.": "见过的面孔我从不忘记。",
    "I never hid the truth, least of all from you.": "我从不隐瞒事实，尤其是对你。",
    "I only need one more card to complete the set.": "我只差一张卡片就配齐全套了。",
    "I owe everything to him.": "我的一切都归功于他。",
    "I plucked a lemon from the tree.": "我从树上摘下一枚柠檬。",
    "I plucked an orange from the tree.": "我从树上摘了一个橙子。",
    "I plunked down on one of the small metal chairs.": "我重重地坐在了其中一把金属小椅子上。",
    "I politely refused their invitation.": "我礼貌地回绝了他们的邀请。",
    "I prefer reading non-fiction.": "我喜欢看纪实作品。",
    "I pulled off the road at a scenic overlook.": "在一个可以眺望优美风景的地方，我将车停在了路旁。",
    "I put aside half an hour every day to write my diary.": "我每天留出半个小时写日记。",
    "I quickly focused the camera on the children.": "我迅速把照相机的镜头对准孩子们。",
    "I read a storybook when I'm angry.": "我生气的时候我会读故事书。",
    "I read the book in one sitting.": "我坐下来一口气就把那本书看完了。",
    "I realized I had to surmount the language barrier.": "我认识到我必须得克服语言障碍。",
    "I realized I'd walked into a trap.": "我意识到自己稀里糊涂落入了陷阱。",
    "I really admire her courage and patience.": "我很佩服她的勇气和耐心。",
    "I really admire his capacity for work.": "我真钦佩他的工作能力。",
    "I really admire your enthusiasm.": "我确实钦佩你的热情。",
    "I really appreciate your help.": "我非常感谢你的帮助。",
    "I really love summer evenings.": "我非常喜欢夏天的夜晚。",
    "I received your job resume last week, and was very impressed.": "上周我收到了您的工作简历，给我留下了非常深刻的印象。",
    "I reckon (that) I'm going to get that job.": "我认为我会得到那份工作。",
    "I recommend (that) he see a lawyer.": "我建议他去找个律师。",
    "I recommend the book to all my students.": "我向我所有的学生都推荐这本书。",
    "I refuse to compromise my principles.": "我拒绝在原则问题上妥协。",
    "I regret some of my posts about President @realDonaldTrump last week. They went too far.": "我对上周发布的一些关于总统@realDonaldTrump的帖子感到后悔。它们太过分了。",
    "I relish the challenge of doing jobs that others turn down.": "我喜欢接受挑战做别人拒绝做的工作。",
    "I respect him as a doctor.": "我尊敬他这个医生。",
    "I rested my fishing rod against a pine bough.": "我把我的鱼竿靠在松树的一个大树枝上。",
    "I restrict myself to one cup of coffee a day.": "我限制自己每天只喝一杯咖啡。",
    "I riffled through the pages until I reached the index.": "我快速翻阅至索引部分。",
    "I roped the goat to a post.": "我把山羊拴在一根柱子上。",
    "I run so well I'm planning to enter some races.": "我跑得如此快，正计划参加一些比赛。",
    "I saw you before. You seemed hesitant.": "我以前见过你。你似乎犹豫不决。",
    "I see I was mistaken about you.": "我明白我错看了你。",
    "I see the big round moon.": "我看见那又大又圆的月亮。",
    "I selected a file and pressed the delete key.": "我选定了一份文件，然后按下了删除键。",
    "I send this Valentine's card to remind you that I love you.": "我送上这张情人节卡片是要提醒你，我爱你。",
    "I set the alarm clock for 7 o'clock.": "我把闹钟定在7点钟闹响。",
    "I shall call you Black Beauty.": "我要叫你黑骏马。",
    "I simply adore his music!": "我简直太喜爱他的音乐了！",
    "I sincerely hope you will soon recover.": "我诚恳地盼望你早日康复。",
    "I siphoned the gasoline out of the car into a can.": "我用虹吸管把汽车里的汽油抽到桶里。",
    "I sliced up an onion.": "我把洋葱切成了片。",
    "I smiled back, took his hand, and gave him a light shake.": "我也对他回以微笑，握住他的手，轻轻地与他握了握手。",
    "I sometimes go cycling with my sister.": "我有时和姐姐一起去骑车。",
    "I spotted a shooting star which, to my astonishment, was bright green in colour.": "我看见了一颗划过长空的流星，让我惊讶的是，它是鲜绿色的。",
    "I stared fixedly at the statue.": "我目不转睛地看着那尊雕像。",
    "I started helping him run the business when he went blind.": "他失明以后，我就开始帮他打理生意。",
    "I started to eat too much out of sheer boredom.": "由于实在闲极无聊，我开始无节制地大吃起来。",
    "I started to scrub off the dirt.": "我开始擦除灰尘。",
    "I stopped in several bookshops to browse.": "我去了几家书店，随便浏览了一下。",
    "I stubbed my toe on the step.": "我的脚趾踢在了台阶上。",
    "I stumbled through mud to a garden strewn with straw.": "我跌跌撞撞地走过泥泞来到一个散满稻草的院子。",
    "I suggest (that) we go out to eat.": "我提议我们出去吃吧。",
    "I supervise the packing of all mail orders.": "我监督所有邮购商品的包装。",
    "I support your advocacy of free trade.": "我支持你的自由贸易倡议。",
    "I suppose you think you're funny.": "我想你认为自己很有趣。",
    "I surround you with my light.": "我用我的光包围着你。",
    "I swear by Almighty God...": "我以全能上帝之名发誓…",
    "I take care of them to the best of my abilities.": "我尽全力照顾他们。",
    "I talked to her on my cellphone.": "我用手机跟她通了话。",
    "I thanked my parents for all their self-sacrifice on my behalf.": "我感谢父母为我所做的一切牺牲。",
    "I think her new short hairstyle looks simply great.": "我觉得她新剪的短发看上去简直棒极了。",
    "I think I'll give badminton a miss tonight.": "我今晚不想打羽毛球了。",
    "I think I'll go for a swim.": "我想去游泳。",
    "I think it's incumbent upon us to support him.": "我认为支持他是我们义不容辞的责任。",
    "I think it's really interesting to see how the mind can contain so much.": "我想，能看到大脑能容纳这么多东西真是件有趣的事情。",
    "I think my pet dog is very cute.": "我觉得我的宠物狗很可爱。",
    "I think she has many good qualities besides being very beautiful.": "我觉得她除了非常漂亮之外，还有许多好的品质。",
    "I think the vendor is still there.": "我想那个小贩应该还在那里。",
    "I think they're really useful for making contact with careers development staff and prospective candidates.": "我认为它们在联系职业发展人员和潜在的候选人时非常有用。",
    "I think we can hammer out a solution.": "我想我们能够制定出一个解决方案。",
    "I think we're owed an apology.": "我认为得有人向我们道歉。",
    "I think you owe us an explanation.": "我认为你应当给我们一个解释。",
    "I think you've made the correct decision.": "我认为你的决定是正确的。",
    "I thought I'd die laughing.": "我以为我要笑死了。",
    "I thought they came off very well in the debate.": "我认为他们在辩论中表现非常出色。",
    "I thought we might go to the zoo on Saturday.": "我觉得周六我们可以去动物园。",
    "I threw it in the trash.": "我把它扔进了垃圾桶。",
    "I tied a knot in the rope.": "我在绳子上打了个结。",
    "I took the key for the room off a rack above her head.": "我从她头顶上方的一个架子上拿下了该房间的钥匙。",
    "I took the pad and wrote on it.": "我拿起便笺簿，在上面写了字。",
    "I took to my new boss immediately.": "我立刻对新老板产生了好感。",
    "I trained as a ballet dancer.": "我受过做芭蕾舞演员的训练。",
    "I treasure his friendship.": "我珍重他的友谊。",
    "I tried to emphasize my good points without sounding boastful.": "我在强调自己的优点时尽量不让人觉得是在自我吹嘘。",
    "I tried to warn him, but he wouldn't listen.": "我设法提醒过他，可他就是不听。",
    "I trotted down the steps and out to the shed.": "我小步跑下台阶去棚屋。",
    "I trust John implicitly.": "我完全相信约翰。",
    "I try to rise above prejudice.": "我尽力摆脱偏见。",
    "I use the old calendar I saved to do crafts with my kids.": "我用自己保留下的旧日历和孩子一起做手工。",
    "I wait for their car to vanish before I put up the sign.": "我等到他们的车消失在视线里才挂上标示。",
    "I waited an hour just to see you.": "我等了一个小时只是为了见你。",
    "I want to dye this thing green.": "我想把这玩意染成绿的",
    "I want to get the job on merit.": "我要凭才能得到这份工作。",
    "I want to go along the curve.": "我想要沿着曲线走。",
    "I want to make my meaning crystal clear.": "我想把我的意思解释得清清楚楚。",
    "I want to work in theatre.": "我想从事戏剧工作。",
    "I wanted to make a difference in the world somehow, but I had no idea how to do that.": "我想以某种方式在世界上有所作为，但我不知道该怎么做。",
    "I warmed to her immediately.": "我立即喜欢上了她。",
    "I warmly welcome this decision.": "我热烈欢迎这一决定。",
    "I was able to gain invaluable experience over that year.": "在那一年里我获得了十分宝贵的经验。",
    "I was afraid you'd say no, and my dream would go up in smoke.": "我担心你会说不，那我的梦想就化为乌有了。",
    "I was all too glad to be paid the equivalent of $10 per program and fed steamed pork buns during the taping.": "我太高兴了，因为每一期节目能得到相当于10美元的报酬，而且在录制过程中还能吃到蒸猪肉包。",
    "I was amazed at the extent of his knowledge.": "他知识之渊博令我惊奇。",
    "I was astounded by its beauty.": "我被它的美丽震撼了。",
    "I was baptized a Catholic.": "我受洗成为了一名天主教徒。",
    "I was delighted that you could stay.": "你能留下来我很高兴。",
    "I was doubly attracted to the house—by its size and its location.": "我喜欢这房子有两方面的原因—大小合适而且地点好。",
    "I was fortunate in having a good teacher.": "我很幸运，有位好老师。",
    "I was itching to get involved.": "我渴望参与。",
    "I was just phoning up for a chat.": "我只是打电话聊聊天。",
    "I was pregnant with our third child at the time.": "当时我正怀着我们的第三个孩子。",
    "I was repulsed by the horrible smell.": "这种可怕的气味让我恶心。",
    "I was searching for a pair of grey gloves to go with my new gown.": "我在找一副灰色手套来配我的新礼服。",
    "I was thinking about maybe getting one of those tablet PCs.": "我在考虑买一台平板电脑。",
    "I was too cowardly to complain.": "我胆小得都不敢抱怨。",
    "I was too nervous to eat.": "我紧张得饭都吃不下。",
    "I was too scared to move.": "我吓得动弹不得。",
    "I was trying to save money to go to college.": "我当时正努力攒钱去上大学。",
    "I was weighed down with baggage.": "我被行李压得走不动路。",
    "I waved my arms in order to conduct my local choir.": "我挥舞着手臂来指挥当地的唱诗班。",
    "I will answer for it that he will accomplish the task.": "我保证他能完成这项任务。",
    "I will disable it again after the migration.": "我将在迁移结束后再次禁用它。",
    "I wish you a speedy recovery.": "祝你早日痊愈。",
    "I wish you both a good trip.": "我祝你们俩旅途愉快。",
    "I wonder if I shall take root here, and winter and summer stand covered with ornaments!": "我也许会在这里扎下根来，冬夏都将被这样装饰！",
    "I wonder if you can help me.": "不知您是否能帮我的忙？",
    "I work in the extruded tube business.": "我在挤压管行业工作。",
    "I work out regularly to keep fit.": "我经常做运动以保持健康。",
    "I work very efficiently and am decisive, and accurate in my judgement.": "我工作高效、决策果断而且判断准确。",
    "I would appreciate it if you paid in cash.": "假如你支付现金的话，我会不胜感激。",
    "I would dearly love to marry.": "我热切地想结婚。",
    "I would like a place I could call my own.": "我想要一个只属于我自己的地方。",
    "I would like to pay the bill.": "我来买单吧。",
    "I would oppose changing the law.": "我将反对改变这个法规。",
    "I wouldn't say no to a pizza.": "我倒是想来块比萨饼。",
    "I wrapped a blanket around the baby.": "我用毯子把婴儿裹了起来。",
    "I write personally to each inquirer.": "我亲自给每位问讯者回信。",
    "I yearned to be an actor.": "我曾渴望成为一名演员。",
    "I yielded to temptation and had a chocolate bar.": "我经不住诱惑，吃了一大块巧克力。",
    "I, for one, would prefer to postpone the meeting.": "主张推迟会期的，我就是一个。",
    "I'd advise extreme caution.": "我建议要慎之又慎。",
    "I'd be glad if you could help me.": "你若能帮助我，我会非常感激。",
    "I'd be glad to lend a hand.": "我乐意帮忙。",
    "I'd be grateful if you would keep it a secret.": "你如果能对此保密，我将不胜感激。",
    "I'd dropped a hint about having an exhibition of his work up here.": "我暗示要在这里举办一次他的作品展。",
    "I'd like the heading to be in a different typeface from the text.": "我希望标题和正文使用不同的字体。",
    "I'd like the use of your living room, if I may.": "如果可以，我想用用你的起居室。",
    "I'd like to learn a new language.": "我想学习一门新的语言。",
    "I'd say he was about fifty.": "我猜他五十岁上下。",
    "I'll ask the waitress for the bill.": "我要让女服务员拿账单来。",
    "I'll be doing a live webcast with Jun Loayza tomorrow at my house.": "明天，我将在家中和洛艾萨进行网络直播。",
    "I'll be here, and I'll never leave you.": "我会在这儿，我永远都不会离开你。",
    "I'll be in the shit if I don't get this work finished today.": "要是今天不把这活儿做完，那我就惨了。",
    "I'll call you as soon as I get home.": "我一到家就给你打电话。",
    "I'll definitely apply then.": "那我一定会申请的。",
    "I'll explain it to you step by step.": "我来一步一步地给你解释。",
    "I'll fill in the other details for you.": "我将为你补充其他细节。",
    "I'll have melon to start with.": "我要先吃甜瓜。",
    "I'll hold onto your mail for you until you get back.": "你回来之前我将一直替你保管邮件。",
    "I'll just wipe the table.": "我只擦擦桌子。",
    "I'll love you forever!": "我永远爱你！",
    "I'll pick you up at five.": "我五点钟来接你。",
    "I'll plan to get you a draft of the paper by next Friday.": "我打算下星期五之前给你拿一份论文草稿。",
    "I'll pray for you.": "我将为你祈祷。",
    "I'll repay the money I owe them next week.": "我将在下个星期偿还欠他们的钱。",
    "I'll reserve a table for five.": "我要预订一个5人的餐位。",
    "I'll run a bath for you.": "我去给你放洗澡水。",
    "I'll sure remember this trip!": "我绝不会忘记这次旅行！",
    "I'll tell you a funny story.": "我将给你讲个好笑的故事。",
    "I'll tell you what happened afterward.": "我告诉你后来发生了什么事。",
    "I'll try a herbal remedy to calm him down.": "我会尝试用一种香草疗法使他平静下来。",
    "I'll write you a receipt.": "我来给你开一张收据。",
    "I'm a great winner and I try to be a good loser.": "我赢得起，也要努力做一个输得起的人。",
    "I'm a lover of the outdoors.": "我是个户外活动爱好者。",
    "I'm a product of the postwar baby boom.": "我是战后婴儿潮的产物。",
    "I'm a tidy person.": "我这个人讲究整洁。",
    "I'm afraid geography is not my strong suit.": "恐怕地理不是我的强项。",
    "I'm cautiously optimistic.": "我持谨慎的乐观态度。",
    "I'm convinced that she's innocent.": "我坚信她是清白无辜的。",
    "I'm determined to succeed.": "我决心要获得成功。",
    "I'm dying for a breath of fresh air.": "我真想呼吸点新鲜空气。",
    "I'm enrolled in a graduate programme in public administration.": "我正在攻读公共管理专业的研究生课程。",
    "I'm free now to live wherever I please.": "我现在想住哪里就住哪里。",
    "I'm glad that you're over the flu.": "我很高兴你的流感好了。",
    "I'm going to buy a surfboard and learn to surf.": "我要去买个冲浪板来学冲浪。",
    "I'm hungry. Let's stop for lunch.": "我饿了。我们停下来吃午饭吧。",
    "I'm in deadly earnest.": "我是非常认真的。",
    "I'm into electronics myself.": "我自己对电子学很感兴趣。",
    "I'm learning how to budget.": "我正在学习怎样编制预算。",
    "I'm longing to meet her.": "我正渴望着见她。",
    "I'm looking for a cooker today.": "我今天在找一个炊具。",
    "I'm looking forward to seeing you perform.": "我期待着看你演出。",
    "I'm lucky in that I've got four sisters.": "我很幸运，因为我有四个姐妹。",
    "I'm not stupid, you know.": "你要知道，我不是傻子。",
    "I'm perfectly content just to lie in the sun.": "我在阳光下躺着就感到非常满足。",
    "I'm perfectly willing to discuss the problem.": "我十分乐意讨论这个问题。",
    "I'm pretty sure (that) he'll agree.": "他会同意的，对此我有相当的把握。",
    "I'm proud of my Italian roots.": "我为我的意大利血统感到骄傲。",
    "I'm ready to brush my teeth!": "我准备好去刷我的牙了！",
    "I'm saving for a new bike.": "我正攒钱想买辆新自行车。",
    "I'm so glad that we've found you at last!": "我太高兴了，我们终于找到你了！",
    "I'm so happy I can scarcely breathe!": "我高兴得几乎不能呼吸了！",
    "I'm sorry I left you off the list—it wasn't intentional.": "很抱歉没把你列在名单里—我不是有意的。",
    "I'm sorry, but I'm not in charge of scheduling or logistics.": "很抱歉，我不负责日程安排或后勤工作。",
    "I'm sorry. How careless of me.": "对不起，我太粗心了。",
    "I'm sure that you will get your wish.": "我相信你会心想事成。",
    "I'm telling you all this man to man.": "我要把这一切都坦率地告诉你。",
    "I'm the lion king of the sea!": "我是海上的狮子王！",
    "I'm tired of watching you invest our money in insane projects.": "我看够了你将我们的钱投到一些荒唐的项目上。",
    "I'm usually home by 6 o'clock.": "我一般6点钟回到家。",
    "I'm writing to enquire about language courses.": "特此致函询问有关语言课程事宜。",
    "I've been invited to meet with the ambassador.": "我已经被邀请和大使会晤。",
    "I've converted to organic food.": "我改吃有机食物了。",
    "I've got a dental appointment at 3 o'clock.": "我约了3点看牙医。",
    "I've got a hot date tonight.": "我今晚有一场令人激动的约会。",
    "I've got a long report I must dictate.": "我拿到了一份我必须要口述的很长的报告。",
    "I've got a lump on my shoulder.": "我的肩膀上有个肿块。",
    "I've got a pleasant little apartment.": "我有一套舒适的小公寓。",
    "I've got a sore tummy.": "我胃痛。",
    "I've had a devil of a job finding you.": "我费了九牛二虎之力才找到你。",
    "I've had the benefit of a good education.": "我得益于受过良好教育。",
    "I've never been lonely in all my life.": "我一生中从未感到过孤独。",
    "I've noticed that you spend a lot of time tending your garden.": "我注意到你花了很多时间照料你的花园。",
    "I've quit smoking.": "我戒了烟。",
    "I've seldom felt so happy.": "我很少感到过这么快乐了。",
    "I've torn a calf muscle.": "我拉伤了小腿肌肉。",
    "I've worked here for nearly two years.": "我已经在这里工作了将近两年。",
    "Iconoclasts face alienation and failure, but can also be a major asset to any organization.": "反传统者面临着被疏远和失败的处境，但他们也可能成为任何组织的主要资产。",
    "Ideas on childcare may differ considerably between the parents.": "在抚育儿童方面父母的观点可能迥然不同。",
    "If at any point you feel yourself becoming tense, make a conscious effort to relax.": "如果什么时候你感到自己变得紧张了，就有意识地努力去放松。",
    "If employees' ways of working together succeed over and over, consensus begins to form.": "如果员工们的合作方式一次又一次取得成功，共识就会开始形成。",
    "If he finds out, he'll scold me.": "如果他发现了，他会责骂我。",
    "If he had uncomplimentary thoughts about the tale-teller, he kept them to himself.": "如果他对搬弄是非的人有什么不好的看法，他也不会说出来。",
    "If only I had gone by taxi.": "我要是乘出租车去就好了。",
    "If she could just establish the time the picture had been taken, Mick would have a watertight alibi.": "只要她能确定拍这张照片的时间，米克就可以有一个无懈可击的不在现场的证据。",
    "If she were involved in business, she would make a strong chief executive.": "如果她经商的话，将会是一位有力的首席执行官。",
    "If Siri had an address, here is it.": "如果 Siri 有地址的话，这儿就是了。",
    "If the drought continues there's going to be a famine.": "如果旱灾继续下去很可能要发生饥荒。",
    "If their actions deviate substantially from what we consider acceptable, we may label them evil.": "如果他们的行为大大偏离我们认为可接受的范围，我们可能会给他们贴上邪恶的标签。",
    "If there's one rule that most parents cling to in the confusing, fast-changing world of kids and media, it's \"No screens before age 2.\"": "在令人困惑、瞬息万变的儿童与媒体世界中，如果说有一条大多数父母坚守的规则，那就是“两岁前不接触屏幕”。",
    "If they play their cards right, they should be able to blend European and South American styles.": "如果他们能打好手中的牌，他们有能力融合欧洲和南美风格。",
    "If we can help ease their financial burden, we will.": "如果我们能够帮助他们减轻经济负担，我们一定会尽力。",
    "If word got out now, a scandal could be disastrous.": "如果现在泄露消息，丑闻可能会是灾难性的。",
    "If you are a student, you can omit questions 16–18.": "学生可以免做16–18题。",
    "If you are not sure of how to use any apparatus, ask your teacher for help.": "如果你不知道如何使用任何仪器，向老师寻求帮助。",
    "If you are unsure of how to use any apparatus or how to operate, ask your teacher for help.": "如果你不确定如何使用仪器或操作，请向老师寻求帮助。",
    "If you believe in yourself you can succeed.": "对自己有信心，你就能成功。",
    "If you can't enjoy the music at a sensible volume, why not use earphones?": "如果你不能在合适的音量下享受音乐，为什么不使用耳机呢？",
    "If you cook, I'll do the washing-up.": "如果你做饭，我就洗碗。",
    "If you couldn't attend either of the concerts and are currently gnashing your teeth at having missed out, don't despair.": "如果你两场音乐会都去不了而为此咬牙切齿的话，别绝望。",
    "If you don't go, neither will I.": "如果你不去，我也不会去。",
    "If you don't know your cholesterol level, it's a good idea to have it checked.": "如果你不知道自己的胆固醇水平，最好去查一下。",
    "If you get stuck, click on Help.": "如果你碰到困难，请点击“帮助”。",
    "If you have not played, download it now!": "如果你没玩过，现在就去下载吧！",
    "If you look at the paper under a microscope you will see the fibres.": "如果你在显微镜下观察这张纸，你就会看到纤维。",
    "If you mix blue and yellow, you get green.": "蓝色和黄色相混合就是绿色。",
    'If you see any bubbles coming up from the bottom of the pan, it\'s too hot—the liquid should "shimmer" rather than bubble.': "如果看到锅底有气泡升起，就说明温度过高了——汤水应该保持“微微闪光”而不是起泡。",
    "If you see litter in the corridor, pick it up.": "如果你看到走廊里有垃圾，就把它捡起来。",
    "If your skin becomes red, sore or very scaly, consult your doctor.": "如果你的皮肤变红，疼痛或严重脱皮，请咨询医生。",
    "Images of deer and hunters decorate the cave walls.": "洞穴壁上装饰着鹿和猎人的画像。",
    "Imagine 4G-enabled helmets that can project a building infrastructure diagram onto a firefighter's visor to help them make their way through a smoke-filled building.": "想象一下具有 4G 功能的头盔将建筑基础设施图投影到消防员的面罩上，这能帮助他们在充满烟雾的大楼里面找到通路。",
    "Imagine what life would be like without the internet.": "想象一下，没有互联网的生活会是什么样子。",
    "Imagine you and me going to outer space.": "设想一下你和我将去到外太空。",
    "Immigration is a controversial issue in many countries.": "移民在很多国家都是一个有争议的问题。",
    "Imperial Nectar, a hundred-eighty a shot.": "宫廷玉液酒，一百八一杯~",
    "Importantly, there were also some promising effects of the new intervention on actual behavior.": "重要的是，新的干预措施对实际行为也产生了一些有希望的影响。",
    "Improvements in a firm's information technology hardware and software are a proven way to increase the efficiency of employees who do the majority of their work on computers.": "改进公司的信息技术硬件和软件已被证明是提高在电脑上工作的员工效率的有效方法。",
    "In 'run fast', the adverb 'fast' is a postmodifier.": "在run fast中，副词fast是后置修饰词。",
    "In 1918, Austria became a republic.": "1918年奥地利成为共和国。",
    "In 1999, China and Portugal successfully achieved the smooth transition and handover of Macao.": "1999年，中国与葡萄牙成功实现澳门平稳过渡和政权交接。",
    "In a few seconds she was wide awake.": "片刻之间她完全醒来。",
    "In a mass layoff, 50 or more workers are laid off at a time.": "在大规模裁员中，一次有50个或更多的工人被解雇。",
    "In a quart pitcher, dissolve the sugar and salt in the hot water.": "在一个夸脱罐里，将糖和盐溶解在热水中。",
    "In a rousing speech the minister hit out at racism in the armed forces.": "在一次激励人心的讲话中，部长严厉抨击了军中的种族主义。",
    "In a statement on its website, the company says it wants Barbies to look more like real people.": "该公司在其网站上的一份声明中表示，他们希望芭比娃娃看起来更像真人。",
    "In a strange way she seemed ennobled by her grief.": "奇怪的是，忧伤使她显得更加高贵。",
    "In accordance with this kind of purism came an emphasis on studying composers' manuscript notations, a relatively new field of musicology that is flourishing even today.": "与这种纯粹主义相一致的是对作曲家手稿符号的研究，这是音乐学中一个相对较新的领域，直到今天仍在蓬勃发展。",
    "In an excess of enthusiasm I agreed to work late.": "我一时热情过度答应了工作到很晚。",
    "In ancient mythology there was no impassable gulf separating the divine from the human beings.": "在上古神话中，神与人之间没有不可逾越的鸿沟。",
    "In chemistry, less is more.": "在化学上，少即是多。",
    "In conversation, he was suave and urbane.": "谈话中他彬彬有礼且温文尔雅。",
    "In either case, the insistence that we are in the right place at the right time puts a very stringent constraint on our possible future actions.": "无论哪种情况，坚持我们在正确的时间出现在正确的地点，都会对我们未来可能采取的行动造成非常严格的限制。",
    "In fact, I'd like your autograph.": "事实上，我想要你的签名。",
    "In French the adjective must agree with the noun in number and gender.": "法语中形容词必须在数和性上与名词一致。",
    "In general, the plan is practical.": "总的来说，这个计划切实可行。",
    "In her spare time she does voluntary work.": "她在业余时间做义工。",
    "In his hand, he carried a gold-tipped cane.": "他手里拿着一根有金制端部的手杖。",
    "In his retirement, he lived a life of ease.": "他退休后过着悠闲舒适的生活。",
    "In idle moments, he carved wooden figures.": "他空闲时就刻木雕。",
    "In its new format, the magazine hopes to attract a much wider readership.": "这份杂志希望以新的版式吸引更多的读者。",
    "In my hometown, there was a big old tree opposite the school.": "在我的家乡，学校对面有一棵很大的古树。",
    "In order to conclude the business, I hope you'll meet me halfway.": "为了做成这批生意，我希望双方都各让步一半。",
    "In order to sustain those relationships, you must be able to work in their best interests as well.": "为了维持这些关系，你也必须能够为对方的最佳利益着想。",
    "In places the path can be wet and slippery.": "这条小径有些路段又湿又滑。",
    "In recent years, doctors have been trained specifically for general practice.": "近些年来，已有医生接受专门培训从事全科诊疗。",
    "In spite of my outward calm I was very shaken.": "尽管表面看似镇静，我内心却非常慌乱。",
    "In the afternoon, they go back out, hoping for that buck.": "下午，他们又回去了，渴望着那只雄鹿。",
    "In the Chinese tradition, the rainbow is a common symbol for marriage because the colours represent the union of yin and yang.": "在中国的传统中，彩虹是婚姻的普遍象征，因为它的颜色代表着阴阳的结合。",
    "In the future we envision a federation of companies.": "我们设想将来会有公司联盟。",
    "In the realm of olfaction, we must make do with descriptions and recollections.": "在嗅觉领域，我们只能勉强依赖于描述与回忆。",
    "In theory, a girl may veto the spouse her parents have chosen.": "理论上，女孩可以不接受她父母已为自己选择的配偶。",
    "In those days we often went to dig for wild vegetables.": "那时候我们常常出去挖野菜。",
    "Inflation is moving firmly downward.": "通货膨胀在稳步下降。",
    "Influenced by old ideas, some units assign posts according to seniority.": "由于受旧观念的影响，有些单位分配工作按资排辈。",
    "Ingrid was a walker, even in Los Angeles, where a pedestrian is a rare sight.": "英格丽德是个步行者，即使在行人少见的洛杉矶也是如此。",
    "Inside, Frannie was raging.": "内心里，弗兰尼怒不可遏。",
    "Inspirational speeches confront the emotions.": "励志演讲直面情感。",
    "Install the ML upgrade, then reboot.": "安装 ML 升级，然后重新启动。",
    "Instead of covering up imperfections, oftentimes, the best approach is to gracefully admit to them when they happen.": "对于瑕疵，最好的办法常常不是掩盖他们，而是当它们出现时，优雅地承认它们。",
    "Instead of rushing at life, I wanted something more meaningful.": "我不想在生活中忙忙碌碌，而想做更有意义的事。",
    "Inter-racial marriages have become commonplace.": "不同种族间的通婚已经变得很常见。",
    "Interest in elite high school math competitions has grown in recent years.": "近年来，人们对精英高中数学竞赛的兴趣有所增加。",
    "Iran reopened its embassy in London.": "伊朗重新开放了在伦敦的大使馆。",
    "Iron and some nickel, both of which are metals.": "铁和一些镍，它们俩都是金属。",
    "Iron deficiency anemia makes children act inattentive, apathetic, and irritable.": "缺铁性贫血会导致儿童注意力不集中，对外界缺乏兴趣和易怒。",
    "Is it a grape or a plum?": "这是葡萄还是李子？",
    "Is it the artery of Africa?": "它是非洲的动脉吗？",
    "Is it wrong to try to save the life of someone you love?": "尽力挽救你爱的人的生命错了吗？",
    "Is that optional course as hard as everybody says?": "那门选修课真像大家说的那么难吗？",
    "Is the nest the bird's home?": "鸟巢是鸟的家吗？",
    "Is the printer plugged in?": "打印机接上电源没有？",
    "Is the television still under guarantee?": "这台电视机还在保修期内吗？",
    "Is there a bank near here?": "这附近有银行吗？",
    "Is there a cut-off point between childhood and adulthood?": "童年与成年之间有分界线吗？",
    "Is your work permit in order?": "你的工作许可证有效吗？",
    "Isotopic analysis of shells allowed geologists to measure another glacial effect.": "对贝壳的同位素分析使得地质学家可以测量另一种冰川效应。",
    "It can be beneficial to share your feelings with someone you trust.": "与你信任的人分享你的情感会是有益的。",
    "It can be used to express your lack of complete knowledge about the multitude of subjects.": "它可以用来表示你对众多话题并不完全了解。",
    "It can generate 194 megawatts of electric power, but that's just a drop in the bucket.": "它可以产生194兆瓦的电力，但那只是沧海一粟。",
    "It can help connect people.": "它能帮助人们建立联系。",
    "It changes the way we think, feel and interact with one another.": "它改变了我们思考、感受和与他人互动的方式。",
    "It comes in bright primary colours that kids will love.": "它的颜色都是孩子们喜爱的亮丽原色。",
    "It could disrupt the food chains there.": "它可能会破坏那里的食物链。",
    "It describes completely the facility and its safety basis.": "它完整地描述了设备和它的安全基础。",
    "It did not affect his love for Rose, nor her love for him.": "这并不影响他对露丝的爱，也不影响露丝对他的爱。",
    "It did not persuade them to abandon the war but it did force them to reappraise their strategy.": "这没有说服他们放弃这场战争，但却迫使他们重新评估他们的战略。",
    "It does sometimes help to know the nutritional content of foods.": "了解食物的营养成份有时的确有用。",
    "It doesn't matter whether people are heterosexual or homosexual.": "一个人是异性恋还是同性恋无关紧要。",
    "It encourages creation and innovation.": "它鼓励创造和创新。",
    "It gave him a noticeable smartness.": "那道伤疤赋予了他一种引人注目的精明气质。",
    "It gave me a feeling of satisfaction.": "它给了我一种满足感。",
    "It had been a long and tiring day.": "那是漫长而又累人的一天。",
    "It happened late last century—in 1895 to be exact.": "那事发生在上个世纪末—确切地说，发生在1895年。",
    "It has a beautiful campus.": "它有着美丽的校园。",
    "It has encountered utter failure since its stock debut.": "自上市以来，它遭遇了彻底的失败。",
    "It has seen a decline in verbal agreements.": "口头协议有所减少。",
    "It has taken years to earn their trust.": "花了好多年才赢得他们的信任。",
    "It has the double advantage of being both easy and cheap.": "它具有既方便又便宜的双重优点。",
    "It has wings that can fold.": "它有可以折叠的翅膀。",
    "It helps avoid unnecessary spending.": "它有助于避免不必要的支出。",
    "It hit me that I had a choice.": "我突然意识到我可以有所选择。",
    "It hurts when I bend my knee.": "我的膝盖一弯就疼。",
    "It is a bond characterized by cooperative practices and strengthened by the concern for the well-being of others or the common good.": "这是一种以合作实践为特征、因关心他人福祉或公共利益而愈发牢固的纽带。",
    "It is a buffet, right? I love wedding buffets.": "那是一个自助餐，对吗？我最喜欢婚礼自助餐了。",
    "It is a destination that can be reached if we pursue a sustained dialogue like the one that you will commence today, and act on what we hear and what we learn.": "如果我们追求像我们今天开始的这样一个可持续的对话，对我们的所听和所知有所行动，这个目标是可以达成的。",
    "It is a great honor to speak at the ceremony.": "很荣幸能在典礼上发言。",
    "It is a perfect tourist destination.": "它是一个完美的旅游目的地。",
    "It is a solid player in the cloud storage market now.": "它是目前云存储市场上一个有力的竞争者。",
    "It is a tremendous joint effort to protect the range of marine habitats.": "保护各类海洋栖息地需要付出巨大的共同努力。",
    "It is a unique haven of endangered species.": "它是濒危物种的独特避难所。",
    "It is an impressive achievement.": "这是一项令人敬佩的成就。",
    "It is an integral part of everyone's life.": "它是每个人生活中不可或缺的一部分。",
    "It is an occasion for all the family to celebrate.": "那是个全家庆祝的机会。",
    "It is bound to help us achieve greater success.": "它必定会帮助我们取得更大的成功。",
    "It is clear that the U.S. will meet its emission goals.": "很明显，美国将会达到其排放目标。",
    "It is clearly the work of a master craftsman.": "很明显这是工艺大师的作品。",
    "It is close on midnight.": "时近午夜。",
    "It is customary to offer a drink or a snack to guests.": "通常用饮料或小吃招待客人。",
    "It is dangerous to exceed the recommended dose.": "超过建议使用的剂量会有危险。",
    "It is essential that your diet is varied and balanced.": "重要的是你的饮食应当是多样而平衡的。",
    "It is five feet in width.": "它的宽度为5英尺。",
    "It is France versus Brazil in the final.": "决赛是法国队对巴西队。",
    "It is hard to define happiness in one sentence.": "很难用一句话给幸福下定义。",
    "It is important for us to have our eyes examined regularly to check for any sign of eye disease.": "定期检查眼睛是否有眼疾症状对我们来说很重要。",
    "It is important to balance work and rest.": "平衡工作和休息很重要。",
    "It is important to maintain a healthy lifestyle.": "保持健康的生活方式很重要。",
    "It is not merely a job, but a way of life.": "这不仅仅是一份工作，而且是一种生活方式。",
    "It is only natural that he should resent you.": "他会怨恨你是很自然的。",
    "It is only the achievement of these goals that will finally bring lasting peace.": "只有这些目标的实现才会最终带来持久的和平。",
    "It is our curse.": "这是我们的诅咒。",
    "It is probable that the disease has a genetic element.": "这种疾病很可能有遗传因素。",
    "It is quality not price that sells our products.": "我们的产品销路好，靠的是质量，而不是价格。",
    "It is the first restaurant in the city to remove meat from its menu.": "它是该市第一家从菜单中去除肉类的餐厅。",
    "It is used exclusively for its maintenance.": "它专门用于其维护保养。",
    "It is very auspicious.": "这是非常吉祥的。",
    "It is very convenient to pay by credit card.": "用信用卡付款非常方便。",
    "It is vital that once an institution claims to be particularly good at something, it must live up to it.": "至关重要的是，一旦一家机构声称自己在某方面特别擅长，它就必须做到这一点。",
    "It is vital that we act to stop the destruction of the rainforests.": "至关紧要的是，我们应当采取行动制止破坏雨林。",
    "It is wrong to tell lies.": "说谎是不道德的。",
    "It is, furthermore, a two-way street, because Asian businesses are being changed by western business ideas as much as they are changing the ways of others.": "此外，这是一条“双行道”，因为西方商业思想正在改变亚洲公司，同样亚洲公司也在改变其它地区公司的商业模式。",
    "It literally is like something in a dream.": "这简直就像在梦里一样。",
    "It made a very forceful impression on me.": "它给我留下了非常深刻的印象。",
    "It made sense to appoint a banker to this job.": "任命一位银行家做这项工作是合理的。",
    "It makes it possible to analyze the light emitted from stars.": "它使得分析恒星发出的光成为可能。",
    "It makes sense to buy the most up-to-date version.": "买最新的版本是明智的。",
    "It may change their children's ethical values.": "这可能会改变他们孩子的道德价值观。",
    "It may facilitate independent learning.": "它可以促进自主学习。",
    "It may go against your intuition.": "这也许有悖于你的直觉。",
    "It means that the person is valued and worthy of their limited time.": "这意味着这个人是被重视的，值得他们花费有限的时间相处。",
    "It must be better to be able to offer them love and security.": "能给他们爱心和安全感肯定会更好。",
    "It seems a pity to waste this food.": "浪费这些食物真可惜。",
    "It seems that wearing formal office wear puts us in the right frame of mind to conduct business.": "穿上正式的职场着装似乎能让我们进入适合处理商务活动的心态。",
    "It started to hail, huge great stones.": "天空开始下冰雹，巨大的雹子。",
    "It symbolizes India's advancement in high-tech.": "它象征着印度在高科技方面的进步。",
    "It takes courage to admit your mistakes.": "承认错误需要勇气。",
    "It takes in anybody regardless of religion, colour, or creed.": "这个组织接纳任何人，不管其宗教、肤色或信仰。",
    "It takes three hours, whichever route you take.": "无论你走哪一条路都需要三个小时。",
    "It takes time to adapt to a new environment.": "适应新环境需要时间。",
    "It took about 50 minutes to extinguish the fire.": "扑灭那场大火花了约五十分钟。",
    "It took an almost superhuman effort to contain his anger.": "他以超常的克制力强压住怒火。",
    "It took internal whistle-blowing and investigative journalism to uncover the rot.": "通过来自内部的检举和调查性报道才揭露出了这一腐败现象。",
    "It urges us to explore the unknown domain of the universe.": "它促使我们去探索宇宙的未知领域。",
    "It used to be a private, exclusive club, and now it's open to all New Yorkers.": "它曾是一家高档的私人俱乐部，而现在它对所有纽约人开放。",
    "It was a chance meeting that would change my life.": "那次偶然的会面改变了我的一生。",
    "It was a chance to start afresh.": "这是个重新开始的机会。",
    "It was a delightful rural scene.": "那是赏心悦目的乡村风光。",
    "It was a difficult concept to grasp, but I soon latched on.": "那是个难以弄明白的概念，但我很快就理解了。",
    "It was a feasible plan.": "这是一个可行的计划。",
    "It was a good-humoured conference.": "会议的气氛很愉快。",
    "It was a hard and tedious job.": "这是一项艰苦而乏味的工作。",
    "It was a methodical, unexciting chore.": "这是按部就班的乏味的杂务。",
    "It was a miracle that the missing boy arrived home safe and sound.": "那个失踪的男孩安然无恙地回到了家，那真是个奇迹。",
    "It was a model of clarity.": "这是表达清晰的范例。",
    "It was a nifty arrangement, a perfect partnership.": "这既是个绝佳的安排，又是个完美的合作。",
    "It was a perfect summer's day.": "那是个完美的夏日。",
    "It was a performance of verve and vitality.": "这是一场充满激情与活力的演出。",
    "It was a place of deep mystery and enchantment.": "这是一个极其神秘和迷人的地方。",
    "It was a positive miracle that we survived.": "我们能够生还，完全是个奇迹。",
    "It was a real prize due to its rarity and good condition.": "它是一件真正的稀世珍品，因为它不但稀有而且保存完好。",
    "It was a really scary moment.": "那一刻真是吓人。",
    "It was a scene of such domestic bliss.": "这是一幕家庭美满的场景。",
    "It was a title bestowed upon him by the king.": "那是国王赐给他的头衔。",
    "It was a war of attrition.": "这是一场消耗战。",
    "It was an event that would transform my life.": "那是能够彻底改变我一生的一件事。",
    "It was an outlet for their personal fulfillment.": "它是他们实现个人价值的一个出口。",
    "It was an unparalleled opportunity to develop her career.": "这是她发展事业的绝好机会。",
    "It was brilliantly sunny.": "阳光明媚。",
    "It was difficult to understand the local dialect.": "这种方言很难懂。",
    "It was evident that she had once been a beauty.": "很显然的，她曾经是个美人。",
    "It was his duty to obey.": "服从是他的职责。",
    "It was just a really fantastic display of all his work.": "它真的极好地展示了他所有的作品。",
    "It was just a tragic accident.": "这只是一场悲惨的事故。",
    "It was middle-class votes they were pitching for.": "他们试图争取的是中产阶级的选票。",
    "It was much more enjoyable than I had expected.": "它比我原先想的要令人愉快得多。",
    "It was nice and warm yesterday.": "昨天的天气暖洋洋的。",
    "It was nice of them to invite us.": "他们真好，邀请了我们。",
    "It was noticeable how a few people managed to impose their will on the others.": "显而易见，有少数几个人设法把自己的意志强加于别人。",
    "It was really frustrating.": "这真的令人沮丧。",
    "It was remiss of them not to inform us of these changes sooner.": "他们粗心大意，没有早一些通知我们这些变化。",
    "It was strange, how invisible a clerk could feel.": "很奇怪一名职员会感到如此地受人忽视。",
    "It was the best day of my life.": "这是我一生中最美好的一天。",
    "It was the perfect setting for a wonderful Christmas.": "环境气氛无可挑剔，正是一个美好的圣诞节所需要的。",
    "It was the realization of his greatest ambition.": "这就实现了他的宏伟抱负。",
    "It was to some extent a collective endeavour, to which you all contributed.": "某种程度上，这是一种集体性的努力，你们都对此做出了贡献。",
    "It was too good an opportunity to miss.": "这个机会太好了，不容错过。",
    "It was true love between them.": "他们是真心相爱。",
    "It was unfair that he should suffer so much.": "他遭受这么多痛苦是不公平的。",
    "It was unquestionably a step in the right direction.": "这无疑是朝正确方向迈出的一步。",
    "It was very considerate of him to wait.": "他一直在等候着，真是体贴人。",
    "It was very perceptive of you to notice that.": "你能注意到此事，真够敏锐的。",
    "It was, if you like, the dawn of a new era.": "换句话说，那就是新时代的黎明。",
    "It was, perhaps, a parable for the future of biotechnology.": "它可能是未来生物技术的一个启示。",
    "It will be a clear night with some ground frost.": "今夜晴，部分地面有霜冻。",
    "It will drive technological progress on a global scale.": "它将在全球范围内推动技术进步。",
    "It will only slow you down and hinder your career goals.": "这只会拖慢你的速度，阻碍你实现职业目标。",
    "It will reduce regional inequality.": "它将缓解地区不平等现象。",
    "It will require positive action by all in the industry.": "这将需要业内全体同人和衷共济。",
    "It would be better if there were some way to see atmospheric water while it is still vapour, before raindrops form.": "如果在雨滴形成之前有某种方式可以看到仍然是蒸气的大气水分，那就更好了。",
    "It would be nice to have the equivalent capability for XML.": "能为 XML 提供同等的功能就好了。",
    "It would certainly be within his power to authorize a police raid like that.": "他肯定有权批准那种警方突袭行动。",
    "It would deprive him of his individuality.": "这会剥夺他的个性。",
    "It would mark a step forward in the AI industry.": "这将标志着人工智能行业向前迈进了一步。",
    "It would need to deploy a parachute, descend through the clouds and transmit a GPS coordinate to a cell phone tower.": "它需要打开降落伞穿过云层下降，把 GPS 坐标发射到手机基站。",
    "It would take a miracle to make this business profitable.": "让这个公司赢利简直是天方夜谭。",
    "It's a beautiful, clean and orderly city.": "这是一座美丽、干净、整齐的城市。",
    "It's a book for young and old alike.": "这本书老少咸宜。",
    "It's a brilliantly sunny morning.": "这是个阳光灿烂的早晨。",
    "It's a comfort talking to you.": "与你谈谈是一种安慰。",
    "It's a concept that is difficult to render into English.": "这个概念难以用英语来表达。",
    "It's a good idea to spend the first night of your holiday sleeping off the jet lag.": "你假期的第一天晚上睡觉来消除飞行时差反应是个好主意。",
    "It's a lovely old farm.": "那是个宜人的老农场。",
    "It's a matter of the greatest importance to me.": "这对我来说是最重要的事情。",
    "It's a mercy she wasn't seriously hurt.": "幸运的是她伤势不重。",
    "It's a miracle (that) nobody was killed in the crash.": "撞车事故中竟然没有一人丧生，这真是奇迹。",
    "It's a picture of the Great Wall.": "这是一张长城的照片。",
    "It's a play – painful, funny, and powerfully acted.": "这是一出戏–令人痛苦而又逗人发笑，演得很有感染力。",
    "It's a spoof on horror movies.": "这是对恐怖片的滑稽模仿。",
    "It's a useful introduction to an extremely complex subject.": "这是对一门极为复杂的学科的有益入门教程。",
    "It's a very amusing game to play.": "这种游戏玩起来非常有趣。",
    "It's a very well thought out plan.": "这个计划考虑得十分周密。",
    "It's all right. Don't cry.": "不要紧，别哭了。",
    "It's always hard to speculate about the future.": "推测未来总是很难的。",
    "It's amazing how people collect so much stuff over the years.": "人们这些年下来竟能收集到这么多东西，真令人惊奇。",
    "It's amazing how soon you adapt.": "你这么快就适应了，真是令人惊奇。",
    "It's becoming fashionable to have long hair again.": "现在又开始流行蓄长发了。",
    "It's been a pleasure meeting you.": "很高兴认识您。",
    "It's clear that computers work for human beings, not replace them.": "显然，计算机是为人类工作，而不是取代人类的。",
    "It's dangerous to overtake on a bend.": "在弯道强行超车是危险的。",
    "It's freezing cold outside.": "外面极为寒冷。",
    "It's fun to slide on the ice.": "在冰上滑行实在太有趣了。",
    "It's good to be back in civilization after two weeks in a tent!": "在帐篷里住了两个星期后又回到人类文明的生活可真好呀！",
    "It's good to see you again.": "再次见到你真高兴。",
    "It's got extrinsic and intrinsic value for me.": "对我来说，它有外在和内在的价值。",
    "It's hard to find enough superlatives to describe this book.": "用再多的盛赞之辞也难以描述这本书。",
    "It's illegal to deface property.": "在房子上乱涂乱画是非法的。",
    "It's immoral to steal.": "偷盗是不道德的。",
    "It's just as dramatic as a film, only it's real.": "这真和电影一样富有戏剧性，只不过它是现实。",
    "It's just the first half of an idiom.": "它只是一个习语的前半部分。",
    "It's kind of you to help the old cross the road.": "你帮助老人过马路真是太好了。",
    "It's like a backup.": "这就像是一个备份。",
    "It's like a spaceship landed.": "它像一艘降落的宇宙飞船。",
    "It's like an observer, and not the participant any more.": "就像一个观察员，而不再是参与者。",
    "It's lovely and warm in here.": "这里温暖宜人。",
    "It's marvellous what modern technology can do.": "现代技术所能做的真是太了不起了。",
    "It's mathematically impossible.": "这在数学上是不可能的。",
    "It's my best ever score.": "这是我得到过的最好分数。",
    "It's my great honor to attend the award ceremony today.": "很荣幸今天我能参加颁奖仪式。",
    "It's never too late to improve your diet.": "改善饮食什么时候都不嫌晚。",
    "It's nice to know that somebody appreciates what I do.": "知道有人欣赏我所做的事真让人开心。",
    "It's not a thing. It's a human being!": "这不是一件东西，这是一个人！",
    "It's not just a matter of principle.": "这不仅仅是个原则问题。",
    "It's our anniversary.": "今天是我们的周年纪念日。",
    "It's our duty to keep and spread our traditional culture.": "保持和传播我们的传统文化是我们的责任。",
    "It's perfectly normal to feel like this.": "有这样的感觉是完全正常的。",
    "It's real wood—not one of those plastic jobs.": "这是实木的—不是那种塑料产品。",
    "It's similar in size to a tomato.": "大小和西红柿差不多。",
    "It's some 65 miles southwest of Houston.": "它位于休斯敦西南方约六十五英里。",
    "It's such a comfortable bed.": "这床真舒服。",
    "It's Sunday. I skate on Sunday.": "今天星期日。我星期日溜冰。",
    "It's the first letter I've had in ten days.": "这是我十天来收到的第一封信。",
    "It's time to showcase real skills.": "是时候表演真正的技术了！",
    "It's vital not to overheat the liquid.": "最关键的是不要让液体过热。",
    "It's well-established that food prices are an important determinant of food choice.": "众所周知，食品价格是食品选择的重要决定因素。",
    "It's wrong to swear and shout.": "骂人和喊叫是不对的。",
    "Its founder Rodolphe Julian was a canny businessman.": "其创始人鲁道夫·朱利安是一位精明的商人。",
    "Its large leaves often show a delicate purple tint.": "它的大叶子常现出一种柔和的淡紫色。",
    "Its mistake is not to lie, but to proclaim that it will lie, for its very honesty undermines the value of its deceit.": "它的错误不在于撒谎，而在于提前就声明它将会撒谎，恰恰是它的诚实削减了它欺骗的力量。",
    "James flicked a peanut at her.": "詹姆斯朝她轻轻弹一颗花生。",
    "Jane still nurses the pain of rejection.": "简依然怀着被拒绝的痛苦。",
    "Japan's banks are in trouble because of bad loans and the stock market plunge.": "日本各家银行处于困境，缘于不良贷款以及股市的暴跌。",
    "Japanese politics are sui generis.": "日本的政治独一无二。",
    "Jay reads poetry so beautifully.": "杰伊朗读诗歌非常动听。",
    "Jill volunteered to organize a petition.": "吉尔自告奋勇组织请愿。",
    "Jim had provided for just such an emergency.": "吉姆已经为这样的突发事件做好了准备。",
    "Jo doubled up with laughter.": "乔笑弯了腰。",
    "Job applicants have to submit a specimen of handwriting.": "求职者必须提交一份笔迹样本。",
    "John and Isabelle moved apart, back into the sun.": "约翰和伊莎贝尔彼此分开了，回到阳光下。",
    "John brought the absolute proof that we needed.": "约翰拿出了我们需要的确凿证据。",
    "John twisted his ankle badly.": "约翰的脚踝严重扭伤。",
    "Julia's soft heart was touched by his grief.": "朱莉娅心肠软，见他悲伤动了恻隐之心。",
    "Just as in the early days of the Internet in the 1990s, few could see how it could change the world.": "就像二十世纪九十年代互联网刚兴起时一样，当时很少有人能预见它会怎样改变世界。",
    "Just looking at recent years, the change in age-specific birth rates has been drastic.": "仅从近年来的情况来看，各年龄段人口出生率的变化是巨大的。",
    "Karen burst out laughing.": "卡伦突然大笑起来。",
    "Kate gave him a grateful smile.": "凯特感激地对他笑了笑。",
    "Kate's word was law in the Brown household.": "凯特的话在布朗家就是金科玉律。",
    "Kay grasped him by the wrist.": "凯紧紧抓住他的手腕。",
    "Keep off at your peril!": "走开，否则发生危险自己负责！",
    "Keep the soil moist. That way, the seedling will flourish.": "保持土壤湿润,那样小苗就会茁壮成长。",
    "Keeping a proper balance between study and rest keeps us energetic.": "在学习和休息之间保持适当的平衡，能使我们精力充沛。",
    "Kitchen goods are sold in the basement.": "厨房用具在地下室出售。",
    "Knowledge is power.": "知识就是力量。",
    "Land mines are small bombs hidden in the ground and designed to explode when someone steps on them.": "地雷是隐藏在地下的小炸弹，当有人踩到它们时，就会爆炸。",
    "Large flakes of snow began swiftly to fall.": "大片大片的雪花开始飞快地落下。",
    "Laughter is the best medicine.": "欢笑是一副良药。",
    "Learn not just the business theories of today but the business framework of tomorrow from the most acclaimed faculty in the world.": "跟随世界上最著名的教师，不仅要学习现在的商业理论，还要学习未来的商业框架。",
    "Learning a new language is a challenge.": "学习一门新语言是一项挑战。",
    "Learning to relax by whichever method suits you best is a positive way of contributing to your overall good health.": "学会以最适合你的方法来放松是改善身体整体健康状况的一个积极办法。",
    "Leave a gap at the top and bottom so air can circulate.": "在顶部和底部各留一点空隙，这样空气就可以流通了。",
    "Lee tried to hide his excitement.": "李努力掩饰内心的激动。",
    "Len studied it a moment in the beam of his torch.": "莱恩借着手电筒的光把它仔细察看了一会儿。",
    "Let her run wild in the garden.": "让她在花园里尽情奔跑吧。",
    "Let me find, when you enjoy honor and distinction, that you possess a grateful heart.": "我希望，当你享受荣华富贵时，仍拥有一颗感恩的心。",
    "Let me help you off with your coat.": "我来帮你脱大衣吧。",
    "Let me illustrate what I mean with an old story.": "让我用一个老故事来说明我指的是什么吧。",
    "Let me look it up in the catalog.": "让我查一下目录。",
    "Let me see, how about hot pot?": "我想想，吃火锅怎么样？",
    "Let me show you my new dress.": "给你看看我新买的连衣裙。",
    "Let me take your coat.": "让我帮您拿外套吧。",
    "Let me tell you the black things are lima bean pods.": "我告诉你吧，那些黑色的是利马豆荚。",
    "Let us stop a few minutes at that pigeon coop down there.": "咱们到下面那个鸽子窝那儿停几分钟吧。",
    "Let your imagination run wild and be creative.": "让你的想象力自由驰骋发挥创意吧。",
    "Let's arrange a meeting for tomorrow morning.": "我们把会议安排在明天上午吧。",
    "Let's begin at page 9.": "咱们从第9页开始。",
    "Let's blow out the candles together.": "让我们一起吹蜡烛吧。",
    "Let's celebrate National Day.": "让我们来庆祝国庆节吧。",
    "Let's chase the dragon boat.": "我们一同去追逐龙舟吧。",
    "Let's continue the discussion after lunch.": "我们午饭后继续讨论吧。",
    "Let's discuss the problem after class.": "我们课后再讨论这个问题吧。",
    "Let's do our homework.": "让我们做家庭作业吧。",
    "Let's eat our picnic by the lake.": "咱们到湖边去吃野餐吧。",
    "Let's face it: plane rides are stressful.": "让我们面对现实吧：坐飞机让人紧张。",
    "Let's find out anyhow.": "我们无论如何也要弄清楚。",
    "Let's give the children a clap.": "让我们为孩子们鼓掌。",
    "Let's go dancing tonight.": "我们今晚去跳舞吧。",
    "Let's go fishing this weekend.": "咱们这个周末去钓鱼吧。",
    "Let's go for a dip before breakfast.": "我们早饭前去游一会儿泳吧。",
    "Let's go for a drive.": "咱们开车去兜兜风吧。",
    "Let's go on to the next item on the agenda.": "咱们接着进行下一项议程吧。",
    "Let's go out on Saturday night.": "我们星期六晚上出去吧。",
    "Let's have a barbecue!": "我们来一次户外烧烤吧！",
    "Let's have your gut reaction to the facts as we know them.": "请告诉我们你对这些我们了解的事实的直觉反应。",
    "Let's keep in touch.": "咱们保持联系。",
    "Let's make a square.": "我们来做个正方形。",
    "Let's make an early start tomorrow.": "咱们明天一早就出发吧。",
    "Let's meet for a drink after work.": "下班后我们一起去喝一杯吧。",
    "Let's move the meeting to Wednesday.": "我们把会议改到星期三吧。",
    "Let's pick up where we left off yesterday.": "咱们从昨天停下的地方继续吧。",
    "Let's plan a big night next week.": "我们下周组织一次盛大的晚会吧。",
    "Let's play a video game together.": "我们一起玩视频游戏吧。",
    "Let's sit in the back row.": "我们坐最后一排吧。",
    "Let's sit in the shade for a while.": "咱们在阴凉处坐一会儿吧。",
    "Let's toss a coin.": "咱们掷硬币猜边儿决定吧。",
    "Li Dong, 46, is a pioneer in this field.": "46岁的李东是这一领域的先驱。",
    "Life is often likened to a journey.": "人们常把人生比作旅程。",
    "Like a telescope, it has a curved mirror to collect the sunlight.": "和望远镜一样，它有一个曲面镜来聚集太阳光。",
    "Like skilled fashion designers, we novelists clothe stories.": "像娴熟的时装设计师一样，我们小说家给故事穿衣服。",
    "Lions and tigers belong to the cat family.": "狮子和老虎属于猫科。",
    "Listen and recite the dialogue.": "听录音并背诵对话。",
    "Listen! She's calling home!": "听！她在给家里打电话。",
    "Literacy now includes elementary computer skills.": "有文化现在包括基本的计算机技能。",
    "Little bear, can't you sleep?": "小熊，你睡不着吗？",
    "Little by little his diligence was rewarded.": "渐渐地，他的勤奋得到了回报。",
    "Living near the school has a big advantage.": "住在学校附近有个很大的好处。",
    "Liz saw their eyes meet fondly across the table.": "利兹看到他们隔着桌子深情地对视着。",
    "Lizzie bought herself a mountain bike.": "莉齐给自己买了一辆山地自行车。",
    "Local Iraqi officials allege farmers have looted the oil site.": "伊拉克当地官员声称农民们掠夺了油井。",
    "Local people banded together to fight the drug dealers.": "当地人齐心协力打击毒品贩子。",
    "Located where the Belt meets the Road, Jiangsu will contribute more to the Belt and Road construction.": "江苏地处“一带一路”交汇处，将为“一带一路”建设做出更大贡献。",
    "Look for cues about how others perceive you.": "寻找关于别人如何看待你的线索。",
    "Look how lazy we've become.": "瞧我们变得有多懒。",
    "Look on the label or ask your butcher.": "看看标签或询问你的屠夫。",
    "Look, calm down! We'll find her.": "喂，镇静一点！我们会找到她的。",
    "Loose clothing gives you greater freedom of movement.": "衣服宽松，可以活动自如。",
    "Lopez breezed into the quarter-finals of the tournament.": "洛佩斯轻松进入了那次锦标赛的四分之一决赛。",
    "Losing weight is a slow, gradual process.": "减肥是一个缓慢而逐渐的过程。",
    "Lots of people leave this job because they can't hack it.": "很多人由于应付不了这项工作而放弃了。",
    "Love is a deeper, more abiding emotion.": "爱是一种更深、更持久的情感。",
    "Luckily, we both love football.": "幸好我们俩都热爱足球。",
    "Lucky pandas! They love bamboo.": "好运的熊猫！他们爱竹子。",
    "Luffa is a kind of monoecious melon crop.": "丝瓜是一种雌雄同株的瓜类作物。",
    "Luke had an amazingly retentive memory.": "卢克记忆力惊人。",
    "Macaque monkeys are highly social animals.": "猕猴是具有高度社会性的动物。",
    "Madame Clicquot is credited with the perfection of this technique.": "这项工艺的完善要归功于克利科夫人。",
    "Make a paw print mold using modeling clay.": "用粘土做一个爪印模具。",
    "Make sure the camera is level before you take the picture.": "拍照前要保证相机处于水平位置。",
    "Make sure you cut the bread nice and thick.": "你一定要把面包片切得厚厚的。",
    "Make sure you park your car clear of the entrance.": "切莫把车停在入口处。",
    "Make sure you're getting real food without tons of added salt or sugar.": "确保你吃到的是真正的食物，没有添加大量的盐或糖。",
    "Mama met me at the station.": "妈妈在车站接了我。",
    "Mama thrived in the urban environment.": "妈妈在城市中茁壮成长。",
    "Management has given a pledge that there will be no job losses this year.": "资方保证今年不会削减工作职位。",
    "Managing innovation is a delicate art.": "管理创新是一门微妙的艺术。",
    "Mandy's predominant emotion was confusion.": "曼迪的主导情绪是困惑。",
    "Manufacturing, however, constitutes a relatively small proportion of the economy.": "然而，制造业在经济中所占的比例相对较小。",
    "Many are planning to return to their homeland.": "很多人正计划回到自己的祖国去。",
    "Many birds have a remarkable homing instinct.": "很多鸟类具有了不起的返回原地的本能。",
    "Many deaf people have feelings of isolation and loneliness.": "许多失聪的人有孤独和寂寞的感觉。",
    "Many openers have a magnet or set of clamps to grip the open lid.": "许多开启器是用磁铁或夹具来夹紧要开启的盖子。",
    "Many people associate their self-worth with their work.": "许多人将他们的自我价值与工作联系在一起。",
    "Many plants are seasonal.": "许多植物是季节性生长的。",
    "Many rated him the best singer of all time.": "许多人认为他是有史以来最优秀的歌手。",
    "Maria blew him a kiss.": "玛丽亚给了他一个飞吻。",
    "Marina was a confident, happy child.": "玛丽娜是个自信、快乐的孩子。",
    "Mark Spitz was a great athlete.": "马克·斯皮茨是一名伟大的运动员。",
    "Marketing professors call it the decoy effect, which is certainly easier to remember.": "营销学教授称之为诱饵效应，这名字肯定更容易记。",
    "Martina contented herself with a bowl of soup.": "马丁娜喝了一碗汤就心满意足了。",
    "Martine puts it down to, among other things, soap operas and installment plans introduced in the 1970s.": "此外，玛蒂娜将其归因于20世纪70年代推出的肥皂剧和分期付款计划。",
    "Mary gave birth to a healthy baby girl.": "玛丽生了个健康的女婴。",
    "Mary thought that perhaps the sun held back a few minutes just on purpose.": "玛丽想，也许太阳故意推迟了几分钟才下山。",
    "Massage is used to relax muscles, relieve stress and improve the circulation.": "按摩可用于放松肌肉、减轻压力和促进血液循环。",
    "Maureen put the nightmare behind her.": "莫琳将噩梦抛诸脑后。",
    "May I join the art club, Dad?": "爸爸，我可以加入艺术俱乐部吗？",
    "May is the fifth month of the year.": "五月是一年中的第五个月。",
    "Media coverage of the event was mixed.": "媒体对该事件的报道褒贬不一。",
    "Medical treatment was sometimes given to children without parental consent.": "有时候没有征得父母的同意就对孩子进行了医疗救治。",
    "Medicare is available to victims of advanced kidney disease.": "晚期肾病患者可以享受美国联邦医疗保险。",
    "Members of the research group stand atop the stump of a giant redwood tree.": "研究项目组的成员站在一块巨大的红木树桩上。",
    "Michael is a professionally-trained chef.": "迈克尔是受过职业培训的厨师。",
    "Michael may have been a dunce at mathematics, but he was gifted at languages.": "迈克尔在数学方面可能是个笨学生，但他在语言方面是有天赋的。",
    "Might I make a suggestion?": "我可以提个建议么？",
    "Might I use your phone?": "我可以用一下你的电话吗？",
    "Milk from the mother's breast is a perfect food for the human baby.": "母乳是婴儿的最佳食物。",
    "Millions of people are threatened with starvation as a result of drought and poor harvests.": "数百万人因干旱和歉收正受到饥饿的威胁。",
    "Mind that cup, you clumsy oaf!": "当心那个杯子，你这笨手笨脚的家伙！",
    "Mirrors in a room often give an illusion of space.": "房间里的镜子常给人一种空间增大的错觉。",
    "Modern video cameras are light and easy to carry.": "新型的摄像机很轻，容易携带。",
    "Moira bounced into the office.": "莫伊拉蹦蹦跳跳地走进办公室。",
    "Mollie gave an uneasy little titter.": "莫莉不自在地微微窃笑了一下。",
    "Moonlight gleamed on the water.": "月光照在水面上泛起粼粼波光。",
    "Moonlight was silvering the countryside.": "月光下的乡村泛着银光。",
    "More and more corporations are taking an interest in corporate social responsibility.": "越来越多的公司开始关注企业社会责任。",
    "More efforts, as reported, will be made in the years ahead to accelerate the supply-side structural reform.": "据报道，未来几年，中国将进一步努力加快供给侧结构性改革。",
    "More on this study and the star ratings will appear in a subsequent post.": "关于这项研究的更多信息和星级评价将在后续的一篇文章中发布。",
    "More than 60 years after Franklin's death, we are thankfully living in a different world, where women play an important part in every echelon of our society—not least in science, innovation, higher education and research.": "在富兰克林去世60多年后，我们很幸运地生活在一个不同的世界，女性在我们社会的各个阶层都发挥着重要作用——尤其是在科学、创新、高等教育和研究领域。",
    "More women joined the workforce.": "更多的女性加入了劳动力大军。",
    "Moreover, the integration of the European community will oblige television companies to cooperate more closely in terms of both production and distribution.": "此外，欧洲共同体的一体化将迫使电视公司在制作和发行方面进行更密切的合作。",
    "Most adolescent problems are temporary.": "多数青春期的问题都是暂时的。",
    "Most competition cars will only roll over if they hit an obstacle.": "多数赛车在撞到障碍物时都会翻车。",
    "Most consist of timber frames that rest on stone blocks.": "大部分由木框架组成，木框架放置在石块上。",
    "Most of my salary goes on the rent.": "我大部分工资都花在房租上了。",
    "Most of the play is written in verse, but some of it is in prose.": "这剧本大部分是用韵文写的，不过有一些是用散文。",
    "Most of the time, she is bossy and pushy.": "大多数时候，她都是专横、固执的。",
    "Most people think the queen has done a good job over the last 50 years.": "大多数人认为女王在过去的50年中尽职尽责。",
    "Most spiders weave webs that are almost invisible.": "大多数蜘蛛可结成几乎看不见的网。",
    "Most vegetables contain fibre.": "大多数蔬菜含有纤维。",
    "Mother is the home's core.": "母亲是家庭的核心。",
    "Mouse, mouse, go away.": "老鼠，老鼠，请你出去。",
    "Moving house put a severe strain on our finances.": "搬家使我们的经济十分紧张。",
    "Mozart composed his last opera shortly before he died.": "莫扎特在创作出他最后一部歌剧后不久便去世了。",
    "Mozart's compositions are undoubtedly among the world's greatest.": "莫扎特的作品无疑位列于世界上最伟大的作品之中。",
    "Mr. Griffin made a jerky gesture.": "格里芬先生打了个急促而不连贯的手势。",
    "Mr. Jobs's career can be viewed as a consistent pursuit of improving those odds, both for himself and the companies he has led.": "乔布斯的职业生涯可以被看作是一场持续不断的努力去提升这些可能性，既是为了他自己，也是为了他所领导的公司。",
    "Mr. Spero was reluctant to ask for help.": "斯珀洛先生不愿意请求帮助。",
    "Mr. Vlok promised new measures to protect residents, including the dispatch of police and troop reinforcements.": "乌洛克先生答应了新的保护居民的措施，包括派遣增援的警察和军队。",
    "Mummy, I've got a tummy ache.": "妈妈，我肚子疼。",
    "Music can express strong emotion.": "音乐可以表达强烈的情感。",
    "Music filled the night air.": "夜空荡漾着乐声。",
    "My agent has pitched the idea to my editor in New York.": "我的代理人已向我在纽约的编辑力荐这个想法。",
    "My birthday is March twelfth.": "我的生日是在三月十二日。",
    "My brother likes to collect old stamps.": "我弟弟喜欢收集旧邮票。",
    "My car does 35 miles to the gallon.": "我的车一加仑油能跑35英里。",
    "My car needs a new exhaust.": "我的汽车需要一个新排气管。",
    "My classmate has many notebooks.": "我同学有许多本子。",
    "My dad gives me big hugs.": "我爸爸给了我一个大大的拥抱。",
    "My dad is a lorry driver.": "我的父亲是个卡车司机。",
    "My daddy is a kind man.": "我爸爸很善良。",
    "My estimate was bang on target.": "我的估计完全准确。",
    "My eyes met his icy gaze.": "我的双眼迎视他冰冷的目光。",
    "My family means everything to me.": "对我来说家庭意味着一切。",
    "My father is a middle school teacher.": "我父亲是一位中学教师。",
    "My father is a successful senior executive.": "我父亲是一位成功的高管。",
    "My father was not at all nervous about allowing me to wander about freely.": "父亲允许我四处自由地漫游，一点儿也不感到担心。",
    "My favorite cartoon is Journey to the West.": "我最喜欢的动画片是《西游记》。",
    "My friends endured tremendous danger in order to help me.": "为了帮助我，我的朋友们经历了巨大的危险。",
    "My goal this term is to improve my English.": "我这学期的目标是提高英语水平。",
    "My grandparents were quite well-off.": "我的祖父母生活很富裕。",
    "My heart was knocking wildly.": "我的心怦怦直跳。",
    "My heartfelt sympathy goes out to all the relatives.": "我对所有的亲属表示衷心的慰问。",
    "My horse is small but wiry and sure-footed.": "我的马虽矮小，但身体结实，步伐稳健。",
    "My initial reaction was to decline the offer.": "我最初的反应是要婉言谢绝这个提议。",
    "My little grandson is no trouble at all, but his 6-year-old sister is a handful.": "我的小孙子一点不用人操心，但他6岁的姐姐却很难管教。",
    "My lover speaks softly.": "我的爱人话语轻柔。",
    "My mom loves me.": "我的妈妈很爱我。",
    "My mood gradually lightened.": "我的心情渐渐好起来。",
    "My mother drove us to the airport.": "我母亲开车把我们送到了机场。",
    "My news will astonish you.": "我的消息会令你十分惊讶。",
    "My next work was to construct a nest and anchor it in a tree.": "我下一个工作是建造一个巢并把它固定在树上。",
    "My only aim is to represent the United States at the Olympics.": "我惟一的目标就是代表美国参加奥运会。",
    "My parents allow me to stay up late on weekends.": "父母允许我周末晚点睡。",
    "My parents approve of my study plan.": "父母赞同我的学习计划。",
    "My parents encourage me to read more.": "父母鼓励我多读书。",
    "My prime concern is to protect my property.": "我最关心的是保护自己的财产。",
    "My reaction was automatic.": "我的反应是不由自主的。",
    "My research focus is on what happens to our immune system as we age.": "我的研究重点是随着年龄的增长，我们的免疫系统会发生什么变化。",
    "My school did nothing whatsoever in the way of athletics.": "我的学校就体育运动而言没有任何作为。",
    "My shirt was clammy with sweat.": "我的衬衣沾满了汗，又粘又湿。",
    "My shorts were chafing my thighs.": "我的短裤蹭得我大腿疼。",
    "My sole reason for coming here was to see you.": "我到这儿唯一的原因就是来看你。",
    "My son is coming home soon.": "我儿子很快就要回家了。",
    "My teacher agreed to be a character witness for me in court.": "我的老师同意出庭做我的品德信誉见证人。",
    "My turnover increased spectacularly.": "我的营业额大幅上升。",
    "My uncle taught me to juggle.": "我叔叔教我玩杂耍。",
    "My whole family came to my graduation.": "我的家人都来参加了我的毕业典礼。",
    "My wife has just had a baby boy.": "我妻子刚生了个男孩。",
    "My wife's a keen gardener.": "我的妻子是个热衷园艺的人。",
    "My working hours are flexible.": "我的工作时间很灵活。",
    "Neil did not mean to offend anybody with his joke.": "尼尔开那个玩笑并非想冒犯谁。",
    "Neither Mandy nor Susan likes this book.": "曼迪和苏珊都不喜欢这本书。",
    "Neither side would disclose details of the transaction.": "双方都不会透露交易的细节。",
    "Neutrons and protons are bound together in the nucleus of an atom.": "在一个原子的核内，中子和质子聚合在一起。",
    "Never go down on your knees before the enemy.": "在敌人面前你永远不能屈膝。",
    "Never go swimming alone!": "千万别独自一人去游泳！",
    "Never had he been so free of worry.": "他从没这样无忧无虑过。",
    "Never have I had such a good excuse for wallowing in deep warm baths.": "我从不曾有过这样一个好理由，可以好好地享受个热水澡。",
    "Never lose your heart and continue to explore life since it is full of infinite possibilities.": "永远不要灰心，要继续探索生活，因为它充满了无限的可能。",
    "Never make your students feel ignorant.": "千万别让你的学生感到自己一无所知。",
    "Never microwave egg in the shell.": "勿将带壳的鸡蛋放入微波炉内加热。",
    "Nevertheless, this does not mean that modernization and new building should be discouraged in order to renovate and protect heritage buildings.": "然而，这并不意味着为了翻新和保护遗产建筑而应打压现代化和新建。",
    "New businesses thrive in this area.": "新商家在这一地区蓬勃兴起。",
    "New legislation makes it an offence to carry guns.": "新法律规定持枪为犯罪行为。",
    "New York's energetic nightlife is second to none.": "纽约充满活力的夜生活不亚于任何地方。",
    "News of their safety came as a great relief.": "他们平安的消息给大家带来了巨大的安慰。",
    "Newton was an intellectual giant.": "牛顿是一个智力巨人。",
    "Nicola got her prescription for strep.": "妮古拉拿了治疗链球菌性咽喉炎的处方药。",
    "Night temperatures can drop below 15 degrees Celsius.": "夜间气温可能降到摄氏十五度以下。",
    "No amount of make-up could hide her age.": "再多的化妆品也遮掩不住她的年龄。",
    "No detail was too small to escape her attention.": "最微小的细节也逃不过她的注意。",
    "No job has more influence on the future of the world.": "没有哪种工作对世界的未来具有更大的影响。",
    "No matter how dry a desert may be, it is not necessarily lifeless.": "不管沙漠有多干旱，它不一定没有生命。",
    "No more would they torture at the stake.": "他们再也不会在火刑柱上折磨人了。",
    "No one doubted his ability.": "没有人怀疑他的能力。",
    "No one ever questioned her capability.": "从来没有人质疑过她的能力。",
    "No one knows how many people currently surf the Net.": "没人知道现在有多少人在网上冲浪。",
    "No one spotted that the gun was a fake.": "没有人留意到那是一支假枪。",
    "No words can fully express my gratitude.": "千言万语也表达不尽我的感激心情。",
    "None of us are royalty.": "我们都不是皇室成员。",
    "Not a comma was left out.": "一个逗号都没遗漏。",
    "Not only does she speak Spanish, she's also good with computers.": "她不仅会说西班牙语，还精通计算机。",
    "Not to worry—I can soon fix it.": "别着急，我很快就能把它修理好。",
    "Nothing can compel me to do such a thing.": "没有什么能强迫我做这样的事。",
    "Nothing could tempt her to evil.": "什么也不能引诱她做坏事。",
    "Nothing could weaken his resolve to continue.": "什么也不能削弱他继续下去的决心。",
    "Nothing is too difficult if you put your heart into it.": "世上无难事，只怕有心人。",
    "Nothing would induce me to take the job.": "没有什么能诱使我接受这份工作。",
    "Now I can walk to work instead of going by car.": "现在我可以步行去上班，而不必开车了。",
    "Now I feel I could survive anywhere!": "现在我觉得我可以在任何地方生存！",
    "Now the machine is lying idle.": "现在这台机器正处于闲置状态。",
    "Now there are some pretty interesting caves in parts of the western United States, especially in national parks.": "现在在美国西部的一些地方有一些非常有趣的洞穴，尤其是在国家公园里。",
    "Now we have a relation between dx and dz.": "现在我们有了 dx 和 dz 之间的关系。",
    "Now you have a good opportunity to develop a greater understanding of each other.": "现在你们有了一个好机会来增进彼此的了解。",
    "Now you just alternate layers of that mixture and eggplant.": "现在你只用把那种混合物与茄子一层层交叠起来。",
    "Now, I'll throw out a little terminology.": "现在，我要抛出一些术语。",
    "Nuclear power is cleaner than coal.": "核能比煤更清洁。",
    "Ocean colour varies from green to blue, depending on the type and concentration of phytoplankton.": "根据浮游植物的种类和浓度，海洋颜色有从绿色到蓝色不等。",
    "Oestrogen is a female sex hormone.": "雌激素是一种雌性荷尔蒙。",
    "Of course, if you already have severe depressive symptoms, then seek help right away.": "当然，如果你已经有严重的抑郁症状，那么应马上寻求帮助。",
    "Of course, roughly 200 years ago, Indianapolis was an upland forest of beech and maple.": "当然，大约200年前，印第安纳波利斯是一片山毛榉和枫树的山地森林。",
    "Of course, you found your door-mat.": "当然，你找到了你的擦脚垫。",
    "Of these, 40% told census-takers they were Muslims.": "这些人当中，有40%的人告诉人口普查员说他们是穆斯林。",
    "Offering advice on each and every problem will undermine her feeling of being adult.": "每个问题都为她提出忠告会逐渐削弱她的成年意识。",
    "Oh dear! I've dropped a stitch.": "啊呀！我漏了一针。",
    "Oh, do let me help to undo it!": "哦，让我帮你解开它吧！",
    "Oh, great! Today is a rainy day.": "哦，太棒了！今天是个雨天。",
    "Oh, how Gerda's heart beat with anxiety and longing!": "哦，格尔达的心因为焦虑和渴望而跳动得多么厉害啊！",
    "Oh, I'll behave well.": "嗯，我会好好表现的。",
    "Oh, what a beautiful rainbow!": "噢，多美的彩虹啊！",
    "Oh! It's a giant mushroom!": "哇，这真是一朵大蘑菇啊！",
    "Oil pollution could damage the fragile ecology of the coral reefs.": "石油污染可能破坏珊瑚礁脆弱的生态环境。",
    "Old houses are often damp.": "老房子大多都潮湿。",
    "On no consideration can we ignore the urgency of protecting the environment.": "我们绝对不能忽视保护环境的紧迫性。",
    "On Sundays my father always wore that gray apron.": "我父亲总是在星期天穿着那条灰色的围裙。",
    "On the contrary, when we are honest, we are truly free.": "相反，当我们诚实时，我们才是真正的自由。",
    "On this issue he is completely immovable.": "他在这个问题上坚定不移。",
    "Once this symptom happens, blood appears in the vomit and faeces.": "一旦出现这种症状，呕吐物和粪便中就会带血。",
    "Once you modify this file, upload it via RAM.": "一旦您修改了这个文件，通过 RAM 来上传它。",
    "Once you prioritize, look at your choices.": "一旦你确定优先顺序后，请查看你的选择。",
    "One dark brow rose in surprise.": "一道乌黑的眉毛惊奇地挑起。",
    "One database, many possibilities.": "一个数据库，诸多可能性。",
    "One day virtual reality will revolutionize the entertainment industry.": "有朝一日虚拟现实将给娱乐业带来一场革命。",
    "One day, Miss Moon and Anna went to the Arctic.": "一天，穆恩小姐和安娜去了北极。",
    "One day, mommy bought a big cake! A strawberry cake!": "一天，妈妈买了一个大蛋糕！一个草莓蛋糕！",
    "One more, please!": "请再来一个！",
    "One must have a correct estimate of oneself.": "一个人必须对自己有正确的估计。",
    "One obvious benefit of digital downloads is their ability to scratch an immediate itch.": "数字下载一个最明显的好处就是能够立即满足期待。",
    "One of his jackets hung from a hook.": "他的一件夹克衫挂在挂钩上。",
    "One of our main tasks now is to mechanize agriculture.": "我们现在的主要任务之一是实现农业机械化。",
    "One of the most effective ways to concentrate is to write things down.": "集中注意力最有效的方法之一就是把事情写下来。",
    "One of them is the force of gravitation (地心引力), which tries to pull the satellite towards the earth and is like a rope which keeps the satellite from flying away.": "其中一个是地心引力的力量，这股力量试图把卫星拉向地球，就像一根把卫星绑住的绳子，防止卫星飞远了。",
    'One suggestion from the commission is a network of teacher-led "creativity collaboratives", along the lines of existing maths hubs, with the aim of supporting teaching for creativity through the school curriculum.': "一个来自委员会的建议是建造一个由教师领导的“创造力协作”网络，其类似现有的数学中心，目的是通过学校课程为创造性教学提供支持。",
    "One way of doing that is to come up with what's called \"a character sketch\", I don't mean a sketch like a drawing, I guess that's obvious.": "其中一种方法是呈现所谓的“人物素描”，我不是指像画画一样的素描，我想这是显而易见的。",
    "Online education can supplement the traditional kind.": "在线教育可以作为传统教育形式的补充。",
    "Only at that time did he realize that he was wrong.": "直到那时他才意识到自己错了。",
    "Only if a teacher has given permission is a student allowed to leave the room.": "学生只有得到老师的许可才能离开教室。",
    "Only later did she discover a talent for writing.": "她后来才发现自己的写作天分。",
    "Only the emperor can wear it.": "只有皇帝才能穿。",
    "Only when we're polite to others, can we maintain a pleasant relationship with them.": "只有当我们待人礼貌时，我们才能和他人维持愉快的关系。",
    "Opportunities for misinterpretation, error, and self-deception abound.": "误解、犯错和自我欺骗的机会比比皆是。",
    "Optimism may foster good habits that bolster health.": "乐观的态度可能会培养促进健康的好习惯。",
    "Oranges are rich in vitamin C.": "橘子含有丰富的维生素C。",
    "Other countries can teach us a lesson or two on industrial policy.": "其他国家的工业政策，我们可以借鉴一二。",
    "Our aim is to simplify the complex social security system.": "我们的目的是要简化复杂的社会保险体系。",
    "Our anniversary sales started on Monday.": "我们的周年庆促销从周一开始。",
    "Our attitude is one of letting bygones be bygones.": "我们的态度是既往不咎。",
    "Our baby is just starting to crawl.": "我们的宝宝刚开始会爬。",
    "Our brains are hard-wired for instant gratification.": "我们的大脑天生渴望即时满足。",
    "Our children go to the same school as theirs.": "我们的孩子和他们的孩子上同一所学校。",
    "Our duty is to hold ourselves responsible to the people.": "我们的责任，是向人民负责。",
    "Our family always eat cucumber.": "我们家经常吃黄瓜。",
    "Our favourite restaurant was closed, so we had to go elsewhere.": "我们最喜欢的餐馆已关门了，所以我们只好到别处去。",
    "Our field of vision is surprisingly wide.": "我们的视野令人惊奇地广阔。",
    "Our friend Hannah won a ton of money.": "我们的朋友汉娜赢了一大笔钱。",
    "Our future prosperity depends on economic growth.": "我们未来的繁荣昌盛依赖经济的发展。",
    "Our greenhouse is nothing compared with yours.": "我们这个温室比起你们那个简直是小巫见大巫。",
    "Our main concern is to provide quality customer service.": "我们最关心的是为顾客提供优质服务。",
    "Our major concern here is combatting poverty.": "在这里我们最关心的是解决贫穷问题。",
    "Our objective is a free, open, and pluralistic society.": "我们的目标是一个自由、开放和多元化的社会。",
    "Our paths were to cross again many years later.": "许多年以后我们又不期而遇了。",
    "Our plans had gone badly adrift.": "我们的计划已严重受挫。",
    "Our primary concern must be the children.": "我们首先要关心的必须是儿童。",
    "Our products are now traded worldwide.": "我们的产品现在销往世界各地。",
    "Our proposal tries to accommodate the special needs of minority groups.": "我们的提案尽量照顾到少数群体的特殊需要。",
    "Our realty agent says the sales contract is valid.": "我们的房地产代理人称该销售合同是有效的。",
    "Our recognition and deepest tribute go out to them.": "我们向他们致以认可与最深的敬意。",
    "Our school does an exchange with a school in France.": "我们学校与法国的一所学校进行交流。",
    "Our success depends only on ourselves!": "我们的成功只取决于我们自己！",
    "Our superior technology is our ace in the hole.": "我们的优越技术是我们手中的王牌。",
    "Our task is to challenge the U.N. to make a swift decision.": "我们的任务是敦促联合国做出迅速的决定。",
    "Our way was lit by a full moon.": "一轮明月照亮了我们的路。",
    "Our world is just a small part of the cosmos.": "我们的世界仅仅是宇宙的一小部分而已。",
    "Out of Puritanism came the intense work ethic.": "从清教徒主义思想中衍生出的极强职业伦理。",
    "Out of the white lily leaves the Princess peeped, too, and asked what was the matter.": "公主从百合花的叶子里向外窥看，同时问出了什么事。",
    "Output has been drastically reduced.": "产量已急剧下降。",
    "Output should triple by next year.": "到明年产量应增至三倍。",
    "Overfishing can be seriously disruptive to coral.": "过度捕捞会严重破坏珊瑚。",
    "Oxford has a lot to offer visitors in the way of entertainment.": "牛津能向来访者提供很多娱乐活动。",
    "Parents are obliged by law to send their children to school.": "法律规定父母必须送子女入学。",
    "Parents play a crucial role in preparing their child for school.": "父母对孩子做好上学的准备起着至关重要的作用。",
    "Parents shouldn't completely constrain children's viewing.": "父母不应完全限制儿童观看节目。",
    "Parking can be tricky downtown.": "在市中心停车会很难。",
    "Part of the attraction of photography is gadgets and mechanical doodads.": "摄影术的吸引力部分在于它那些小装置和机械玩意儿。",
    "Parts of the route driven by the bus driver have been blocked by recent snowfalls, and some passengers started to gasp and exclaim.": "巴士司机驾驶的路线中有部分路段被近期的降雪堵塞了，有些游客们开始紧张地喘息和惊叫。",
    "Passengers must pass through metal detectors, and their carry-on bags are put through X-ray machines.": "乘客必须通过金属探测器检测，其随身物品也必须经过X射线设备检测。",
    "Patterns of light, reflected by the river, dance along the base of the cliffs.": "被河水倒映出的光影沿着悬崖底部轻快地跳动。",
    "Paul hooked his tractor to the car and pulled it to safety.": "保罗把他的拖拉机挂在那辆小汽车上，然后把它拖到安全的地方。",
    "People are curious by nature.": "人天生好奇。",
    "People don't choose dreams; dreams choose them.": "人们从未选择梦想，是梦想选择了他们。",
    "People in supportive relationships may handle stress better.": "得到支持的人可以更好地处理压力。",
    "People live longer nowadays, and they are better educated.": "如今，人们越来越长寿，受教育程度也提高了。",
    "People often complain that plastics are too durable.": "人们经常抱怨塑料过于持久耐用。",
    "People should decrease the amount of fat they eat.": "人们应减少脂肪的摄入量。",
    "People should eat less fat to reduce the risk of heart disease.": "人们应该少吃脂肪以减少患心脏病的风险。",
    "People still opt for monogamy and marriage.": "人们还是选择单一配偶制和婚姻。",
    "People were awestruck by the pictures the satellite sent back to earth.": "人们对人造卫星送回地球的图片叹为观止。",
    "People were beginning to tire in the midday heat.": "在中午的炎炎烈日下，人们开始感到疲劳。",
    "People will also have to contend with unpredictable shifts in weather patterns.": "人们还要同无法预测的气候变化做斗争。",
    "People will encounter their destiny on the path of escaping from it.": "人会在逃避命运的路上，遇见自己的命运。",
    "People's lifestyles are usually fixed by generational habits and fashions.": "人们的生活方式通常取决于那一代的生活习惯和流行时尚。",
    "Perhaps they navigate by the night sky.": "也许他们通过夜晚的天空来导航。",
    "Peter ought to be ashamed of himself.": "彼得应为自己感到羞耻。",
    "Photos make useful teaching aids.": "照片可以成为有用的教具。",
    "Physics isn't just about pure science with no immediate applications.": "物理学并非没有直接应用价值的纯科学。",
    "Planning documents pledged that the great legacy of the Games would be to lever a nation of sport lovers away from their couches.": "规划文件承诺，奥运会的伟大遗产将推动全国的体育爱好者离开沙发，参与运动。",
    "Plant fruit and nut trees.": "种植水果和坚果树木。",
    "Plants are the ultimate source of all foodstuffs.": "植物是所有食物的最终来源。",
    "Plants burgeon from every available space.": "植物能从任何可获得的空间中迅速生长。",
    "Play volleyball on the beach.": "在沙滩上打排球。",
    "Please accept my sincere thanks.": "请接受我诚挚的谢意。",
    "Please accept this little gift as a souvenir.": "请接受这个小礼物作为纪念品。",
    "Please attach your photo to the application form.": "请把照片附在申请表上。",
    "Please check in half an hour prior to departure.": "请在起飞前半小时办理登机手续。",
    "Please complete the form before you leave.": "请在离开前填好表格。",
    "Please confirm your seat by email.": "请通过电子邮件确认座位。",
    "Please divide the cake into eight equal pieces.": "请把蛋糕平均切成八块。",
    "Please do not hesitate to contact me if you have any queries.": "如果有疑问就请尽管和我联系。",
    "Please don't hesitate to do this.": "请不要犹豫。",
    "Please ensure that the door is locked.": "请确保门已锁好。",
    "Please focus on your studies.": "请专心学习。",
    "Please give me an accurate report of the accident.": "请给我一份准确的事故报告。",
    "Please identify the registered trademark.": "请认明注册商标。",
    "Please remember the traffic rules!": "请记住交通规则！",
    "Please take off your raincoat.": "请脱掉你的雨衣。",
    "Please, mister, can we have our ball back?": "求求你，先生，能把球还给我们吗？",
    "Poetry always loses something in translation.": "诗歌一经翻译总会失去某些东西。",
    "Police suspect a local gang.": "警方怀疑当地的一个不良帮派。",
    "Police were able to identify the man from the photo.": "警方根据照片认出了那名男子。",
    "Police were brought in to marshal the crowd.": "警察奉命来维持秩序。",
    "Polish shoes regularly to protect the leather.": "要经常擦鞋，以保护皮革。",
    "Politicians are ultimately accountable to the voters.": "从政者最终是向选民负责。",
    "Positive feedback is important for anyone to hear.": "听取积极的反馈对每个人来说都很重要。",
    "Postal workers are getting a 5.2% pay rise, backdated to February.": "邮政工人将加薪 5.2%，从二月份起补发。",
    "Posterity will remember him as a great man.": "后人将会记住他是个伟人。",
    "Power tends to corrupt.": "权力容易造成腐化。",
    "Practice will improve your writing.": "练习能提高你的写作水平。",
    "Practise mental arithmetic when you go out shopping.": "外出购物时练习一下心算。",
    "Premature moves in this respect might well provoke a reaction against the reform.": "在这方面过早的行动可能会激起对改革的抵触。",
    "Prick holes in the paper with a pin.": "用大头针在纸上扎洞。",
    "Pride would not allow him to accept the money.": "自尊心不容他接受这笔钱。",
    "Prompt payment of the invoice would be appreciated.": "见发票即付款，将不胜感激。",
    "Protect ocean animals from harmful noises.": "保护海洋动物免受有害噪音的伤害。",
    "Protein synthesis begins when the gene encoding a protein is activated.": "当编码蛋白质的基因被激活时，蛋白质合成就开始了。",
    "Protesters carried a banner reading 'Save our Wildlife'.": "抗议者打着“救救我们的野生生物”字样的横幅。",
    "Pumpkin pie is a traditional American dish served on Thanksgiving.": "南瓜馅饼是美国传统的感恩节食物。",
    "Pure water is neutral with a pH of 7.": "纯净水是中性的，PH值为7。",
    "Put the lid on the garbage can.": "把盖子盖在垃圾筒上。",
    "Qualifying was my only goal, so winning is icing on the cake.": "取得资格是我惟一的目标，因此获胜便是锦上添花。",
    "Quicker turnarounds mean less wasted inventory, more frequent releases, and more profit.": "更快的周转意味着更少的库存浪费、更频繁的发货以及更多的利润。",
    "Radioactivity cannot contaminate the food that is packaged.": "包装好的食品不会受到放射性污染。",
    "Ralph tapped me on the shoulder.": "拉尔夫轻轻地拍了拍我的肩膀。",
    "Ralph was luxuriating in the first real holiday he'd had in years.": "拉尔夫那时正在尽情享受多年来的第一次真正假期。",
    "Rancid oil will taint the flavour.": "变质的油会破坏味道。",
    "Rats had gnawed through the cable.": "老鼠把电缆咬断了。",
    "Reading before bed is a good habit.": "睡前阅读是个好习惯。",
    "Reading brings many benefits.": "阅读有很多好处。",
    "Reading helps develop your imagination.": "阅读有助于培养想象力。",
    "Reading is of vital importance in language learning.": "阅读在语言学习中至关重要。",
    "Reading will enlarge your vocabulary.": "阅读能扩大词汇量。",
    "Reading will increase your vocabulary.": "阅读会增加你的词汇量。",
    "Really, I'm not in the least tired.": "说真的，我一点也不累。",
    "Recent evidence of subtle interactions between earthquakes may overturn this assumption, however.": "然而，最近有关地震之间微妙的相互作用的证据可能会推翻这一假设。",
    "Recently much of their energy has gone into planting a large vegetable garden.": "最近，他们的大部分精力已经花在种植一个大型蔬菜园上。",
    "Recently they have been able to replicate that too.": "最近他们也成功地复制了这一点。",
    'Recognising obesity as a chronic disease with severe complications rather than a lifestyle choice "should help reduce the stigma and discrimination experienced by many people with obesity," he adds.': "认识到肥胖是一种伴有严重并发症的慢性疾病，而不是一种生活方式的选择，“应该有助于减少许多肥胖人士所经历的耻辱和歧视。”他补充道。",
    "Record profits in the retail market indicate a boom in the economy.": "零售市场上有史以来的最高利润显示出经济的突飞猛进。",
    "Red blood cells are roughly the shape of a disk.": "红细胞大致呈圆盘状。",
    "Red lights flashed a warning at them.": "红灯闪亮向他们发出警告。",
    "Red wine gives me a headache.": "我喝红酒会头痛。",
    "Red wine leaves a stain.": "红葡萄酒会留下污渍。",
    "Reduced-calorie cheese is a great substitute for cream cheese.": "低卡路里干酪是奶油干酪的极好替代品。",
    "Reforms are clearly in order.": "改革显然是顺理成章的。",
    "Regular exercise has a direct bearing on fitness and health.": "经常性锻炼对于身体健康有直接影响。",
    "Regular exercise helps prevent weight gain.": "经常锻炼有助于防止体重增加。",
    "Regular exercise will improve blood circulation.": "经常锻炼会促进血液循环。",
    "Relax! Everything will be OK.": "别着急！一切都会好的。",
    "Remember that confidence is the key factor in success.": "要记住自信是成功的关键因素。",
    "Rescue teams are using thermal imaging to locate survivors of the earthquake.": "救援队伍正利用热成像确定地震幸存者的位置。",
    "Rescuers made heroic efforts to save the crew.": "救援人员不畏艰险努力营救全体船员。",
    "Research is the cornerstone of the profession.": "研究是该职业的基石。",
    "Researchers are still trying to isolate the gene that causes this abnormality.": "研究人员仍然在试图分离导致这种畸形的基因。",
    "Respect and politeness are things they should learn at home.": "尊敬和礼貌是他们应该在家里就学会的东西。",
    "Resting your feet on a low object can also help ease back pain when sitting.": "坐下来的时候，把脚放在一个较低的物体上也能帮助减轻背部疼痛。",
    "Retirement doesn't have to be permanent.": "退休不一定是永久的。",
    "Revising for exams gives you a chance to bring together all the individual parts of the course.": "考前复习给你一个把课程各独立部分融会贯通的机会。",
    "Rick is crazy about football.": "里克对足球着了迷。",
    "Rick still believes that justice will prevail.": "里克仍然相信正义会占上风。",
    "Rickettsia is a bacterium which can cause many diseases that are transmitted by blood-sucking parasitic arthropods.": "立克次氏体是一种细菌，这种细菌可引起多种疾病，并通过吸血节肢寄生动物传播。",
    "Rickshaws are not there to haul around tourists.": "人力车不是用来拉游客的。",
    "Riding bikes is a good habit.": "骑自行车是一个好习惯。",
    "Robin opened some champagne.": "罗宾打开了一些香槟酒。",
    "Robonaut2 can handle missions in outer space that are too dangerous for humans.": "Robonaut2 可以在外太空执行对人类来说过于危险的任务。",
    "Ron gave her a knowing smile.": "罗恩向她报以一个会意的微笑。",
    "Rose meets a local teen.": "罗斯遇到了一个当地的少年。",
    "Roses were the bestselling cut flower last year, according to the Flower Council of Holland.": "根据荷兰花卉委员会的调查，玫瑰是去年最畅销的切花。",
    "Royal gossip is a staple of the tabloid press.": "围绕王室成员的飞短流长是小报的主要内容。",
    "Rubbish! You're not fat.": "瞎说！你并不胖。",
    "Running shoes have extra cushioning.": "跑鞋有额外的减震设计。",
    "Russia and Ukraine have been disputing the ownership of the fleet.": "俄罗斯和乌克兰一直在争夺该舰队的所有权。",
    "Rye is tolerant of poor, acid soils.": "黑麦耐贫瘠的酸性土壤。",
    "Sadly, the scientists found 1800 pieces of microplastics per liter of (每升) snow.": "遗憾的是，科学家们在每升雪里发现1800粒塑料微粒。",
    "Sam is in (the) second grade.": "萨姆读二年级。",
    "Sam nodded yes happily and joined them.": "萨姆高兴地点点头，加入了他们。",
    "Sam was born in the country and had a deep affinity with nature.": "萨姆在乡下出生，特别喜爱大自然。",
    'Sam\'s tent is on "Weird Street," a section of the encampment fronting Atlantic Avenue.': "山姆的帐篷位于“神秘街道”，这是面对大西洋大道的一块营地。",
    "Sandy found out it was a worm virus.": "桑迪发现它是一种蠕虫病毒。",
    "Sara confided to her journal.": "萨拉在日记中倾吐心事。",
    'Sarah jokingly called her "my monster."': "萨拉开玩笑地叫她“我的怪物。”",
    "Sarasota city council made several attempts to outlaw sleeping rough, finally finding a formula that passed muster with the courts in 2005.": "萨拉索塔市议会多次尝试立法禁止露宿街头，最终拟定的方案在2005年获得了法院的认可。",
    "Saving energy is saving money.": "节约能源就是节约金钱。",
    "Schubert set many poems to music.": "舒伯特为许多诗歌谱了曲。",
    "Scientists analyze the data to find patterns.": "科学家分析数据，寻找其中的规律。",
    "Scientists around the world are working to discover a medicine for AIDS.": "世界各地的科学家都在努力寻找治疗艾滋病的药物。",
    "Scientists can't invent new minutes.": "科学家也发明不出新的分钟。",
    "Scientists discovered a new kind of insect.": "科学家发现了一种新昆虫。",
    "Scientists have used genetic engineering to protect tomatoes against the effects of freezing.": "科学家们已利用基因工程来保护番茄不受严寒的影响。",
    "Scotland will reach the national target in carbon emissions reduction ahead of schedule.": "苏格兰将提前实现全国碳减排目标。",
    "Secondly, we need to underline the need for the government to take leadership on these issues.": "其次，我们需要强调政府在这些问题上发挥领导作用的必要性。",
    "Secondly, young people might benefit from early exposure to the Internet for they can start their learning ahead of formal schooling.": "其次，年轻人可能受益于早期接触互联网，因为他们可以在接受正式的学校教育之前开始学习。",
    "Seen from afar, its towering buildings beckon the visitor in.": "远远望去，它的高耸建筑就像在召唤游客。",
    "Seldom had he seen such beauty.": "他以前很少见过这样的美景。",
    "September is here, bringing with it a chill in the mornings.": "9月到了，带来了清晨的寒意。",
    "September is the ninth month of a year.": "九月是一年中的第九个月。",
    "Seven massive columns rise up from a marble floor.": "七根巨大的圆柱从大理石地面拔地而起。",
    "Seven minus three is four (7 – 3 = 4).": "七减去三等于四。",
    "Seven sheep and eight ox.": "七只羊，八头牛。",
    "Shall I send you the book?": "我把书给你寄去，好不好？",
    "Shall I take my host family a gift?": "我要不要给主人家带件礼物呢？",
    "Shall we go to the supermarket?": "我们去超市好吗？",
    "Shall we have a beer?": "我们来杯啤酒吧？",
    "She accidentally knocked the glass off the shelf.": "她无意中把架子上的玻璃杯碰了下来。",
    "She accused her husband of being a coward.": "她指责自己的丈夫是个胆小鬼。",
    "She added her comments in the margin.": "她在页边空白处加上了她的评语。",
    "She argued her case with considerable passion.": "她相当激动地为自己的主张提出论据。",
    "She argued powerfully for reform.": "她为改革进行了有力的辩论。",
    "She arranged everything with her customary efficiency.": "她以她特有的高效率把一切都已安排妥当。",
    "She aspired to a scientific career.": "她有志于科学事业。",
    "She became a professional mezzo-soprano.": "她成为一名专业的女中音歌手。",
    "She bent forward to pick up the newspaper.": "她弯腰去捡报纸。",
    "She bent to pick a red rose.": "她弯下腰摘了一朵红玫瑰。",
    "She bit her lower lip.": "她咬着下唇。",
    "She bit into a ripe juicy pear.": "她咬了一口熟透了的多汁的梨。",
    "She broke her hip in the fall.": "她摔倒时折断了髋骨。",
    "She browsed the shelves for something interesting to read.": "她浏览着书架，想找本有趣的书看。",
    "She came running to meet us.": "她跑着来迎接我们。",
    "She came second in the marathon.": "她在马拉松比赛中获得第二名。",
    "She can hold her own against anybody in an argument.": "她在辩论中不会让任何人占上风。",
    "She can now legitimately claim to be the best in the world.": "现在她可以理所当然地声称自己是世界上最优秀的。",
    "She can sunbathe and pretend she's in Cancun.": "她会进行日光浴并假装她是在坎昆。",
    "She carves in both stone and wood.": "她既做石雕也做木雕。",
    "She chose the present with loving care.": "她满怀爱意精心挑选了这件礼物。",
    "She cleaned a small segment of the painting.": "她擦干净了这幅画的一小部分。",
    "She closed her purse with a snap.": "她啪嗒一声合上了钱包。",
    "She comes from a very artistic family.": "她出身于艺术世家。",
    "She completed the routine without even working up a sweat.": "她完成了一套常规动作，连汗都没出。",
    "She continues to grow as an artist.": "她作为艺术家不断有所提高。",
    "She could feel the tension drop away.": "她感到紧张气氛缓和了下来。",
    "She could hear the voices of her friends as they splashed in a nearby rock pool.": "她能听到她的朋友们在附近的岩石泳池里戏水的声音。",
    "She could well afford to pay for it herself.": "她自己完全买得起。",
    "She couldn't digest food properly.": "她无法正常消化食物。",
    "She cracked an egg into the pan.": "她往锅里打了一个鸡蛋。",
    "She cried aloud in protest.": "她大声抗议。",
    "She cropped her hair and dyed it blonde.": "她把头发剪短并染成了金色。",
    "She curtsied to the Queen.": "她向女王行了屈膝礼。",
    "She dared not contradict him.": "她不敢反驳他。",
    "She decided to accept the job offer.": "她决定接受这份工作。",
    "She decides to visit the school library during recess.": "她准备课间休息的时候去参观学校图书馆。",
    "She declaimed the famous opening speech of the play.": "她慷慨激昂地朗诵了这出戏中著名的开场白。",
    'She described the interview as a "complete fabrication."': "她把这次采访描述为“纯属虚构”。",
    "She did a drawing of me.": "她为我画了张素描。",
    "She dipped a quill in ink, then began to write.": "她把羽毛笔蘸进墨水中，然后开始写字。",
    "She doesn't ridicule my timidity.": "她不会嘲笑我的羞怯。",
    "She dresses with casual elegance.": "她的穿着随意而不失雅致。",
    "She drew him away from the pit.": "她把他带离了深坑。",
    "She drew me onto the balcony.": "她把我拉到阳台上。",
    "She drew the figures in outline.": "她简略地勾勒出人物的轮廓。",
    "She drinks wine and beer but no liquor.": "她喝葡萄酒和啤酒，但不沾烈性酒。",
    "She dug into her bowl of pasta.": "她津津有味地吃着碗里的面条。",
    "She dusted some ash from her sleeve.": "她掸去袖子上的灰末。",
    "She embroidered flowers on the cushion covers.": "她在这些靠垫套上绣了花。",
    "She employed a gardener.": "她雇了一个园丁。",
    "She enjoyed the relative informality of island life.": "她喜欢相对轻松随意的岛屿生活。",
    "She entreated him not to go.": "她恳求他不要走。",
    "She failed to withstand the stresses and strains of public life.": "她承受不了作为一个公众人物的生活压力和紧张。",
    "She feels that my apologies are obligatory and not heartfelt.": "她觉得我的道歉是出于义务而不是发自内心的。",
    "She fell and fractured her skull.": "她跌倒摔裂了颅骨。",
    "She felt a small glow of satisfaction.": "她感到了一丝满足的喜悦。",
    "She felt a sudden surge of anger.": "她突然感觉怒火中烧。",
    "She felt anxious before the exam.": "考试前她感到焦虑。",
    "She felt dizzy and nauseous.": "她觉得头晕、恶心。",
    "She felt exhilarated with the speed.": "这种速度令她兴奋不已。",
    "She felt heady with success.": "成功使她得意忘形。",
    "She felt hemmed in by all their petty rules and regulations.": "她觉得受到他们那些琐碎的规章制度的束缚。",
    "She felt secure and protected when she was with him.": "她和他在一起的时候感到很安全。",
    "She felt that she should contribute to the household finances.": "她觉得她应该为家庭财政作些贡献。",
    "She felt the warmth of his arms around her.": "她感到了他双臂搂着她的温暖。",
    "She flashed him a false smile of congratulation.": "她向他虚情假意地微微一笑表示祝贺。",
    "She floated down the steps to greet us.": "她轻盈地下楼来迎接我们。",
    "She found peace through yoga and meditation.": "她通过瑜伽和冥想找到了宁静。",
    "She gave a careless shrug.": "她漠然地耸了耸肩。",
    "She gave a little crow of triumph.": "她轻轻地发出了胜利的欢呼声。",
    "She gave a slow smile.": "她慢慢地笑了笑。",
    "She gave her knee a quick rub.": "她很快地揉了揉膝盖。",
    "She gave her mother a big hug.": "她热烈地拥抱了她的母亲。",
    "She gave him a little pinch.": "她轻轻地拧了他一下。",
    "She gave him a slap across the face.": "她打了他一个耳光。",
    "She gave me clear and precise directions.": "她给了我清晰而准确的指示。",
    "She gave the rope a yank.": "她猛地拽了拽绳子。",
    "She gazed in awe at the great stones.": "她敬畏地凝视着那些巨石。",
    "She gets an allowance for taking care of Amy.": "她照顾艾米是有津贴的。",
    "She gets on well with her peer group.": "她和同龄人相处融洽。",
    "She gets very upset if I exclude her from anything.": "如果有什么事我将她排除在外，她就会非常难过。",
    "She glued the label onto the box.": "她把标签贴在箱子上。",
    "She goes for tall slim men.": "她喜欢瘦高个子的男人。",
    "She got a bank loan to rent and equip a small workshop.": "她取得一笔银行贷款来租用和装备一个小车间。",
    "She got her undergraduate degree from Nanjing University.": "她本科毕业于南京大学。",
    "She got top marks for her essay.": "她的论文得了最高分。",
    "She greeted them effusively.": "她热情地欢迎了他们。",
    "She had a baby last year.": "她去年生了个孩子。",
    "She had a basket on her arm.": "她胳膊上挎着一只篮子。",
    "She had a brilliant idea.": "她想出了一个绝妙的主意。",
    "She had a crush on you, you know.": "你知道吧，她曾暗恋过你。",
    "She had a sweet, lively personality.": "她有着可爱活泼的性格。",
    "She had a tendency to sing flat.": "她的唱音倾向于偏低。",
    "She had allowed her membership to lapse.": "她的会员资格期满终止，没有再续。",
    "She had an aura of authority.": "她有一种权威气质。",
    "She had been on the pill for three years.": "她曾服了3年的避孕药。",
    "She had decided to settle permanently in France.": "她已经决定永久定居法国。",
    "She had given the assignment an A.": "她给这份作业打了个优。",
    "She had homemade ice cream for dessert.": "她吃了些自制冰淇淋当餐后甜点。",
    "She had made a very wise decision.": "她作出了一个非常明智的决定。",
    "She had missed the glorious blooms of the desert spring.": "她错过了沙漠春天的繁花美景。",
    "She handled the situation with great sensitivity and delicacy.": "她慎重而周到地处理了这个情况。",
    "She has a 12-point lead over her nearest rival.": "她领先紧随其后的对手12分。",
    "She has a clear analytical mind.": "她头脑清醒，善于分析。",
    "She has a highly inventive mind.": "她的头脑非常善于创新。",
    "She has a nephew who is just ten years of age.": "她有个才满10岁的侄子。",
    "She has a remarkable inner strength.": "她有非凡的意志力。",
    "She has a six-year-old daughter.": "她有个6岁的女儿。",
    "She has a strong belief in herself.": "她对自己很有信心。",
    "She has a strong natural tendency towards caution.": "她天生非常小心谨慎。",
    "She has a wide circle of friends.": "她交游很广。",
    "She has amazing powers of recall.": "她有惊人的记忆力。",
    "She has an eye for a bargain.": "她善识便宜货。",
    "She has authentic charm whereas most people simply have nice manners.": "她有真正的魅力，而大多数人只是有礼貌而已。",
    "She has become a lot more tolerant and communicative.": "她变成了一个更宽容，更健谈的人。",
    "She has been reliable and punctual.": "她一直可靠守时。",
    "She has cleaved to these principles all her life.": "她一生坚守这些原则。",
    "She has good powers of observation.": "她有很强的观察力。",
    "She has had the tumour removed.": "她已经将肿瘤切除了。",
    "She has lost none of her naivety.": "她丝毫没有失去那份天真烂漫。",
    "She has said nothing regarding your request.": "关于你的要求，她什么也没说。",
    "She has set a shining example of loyal service over four decades.": "四十年间，她树立了一个忠诚服务的光辉榜样。",
    "She has the ability to solve problems quickly.": "她有能力迅速解决问题。",
    "She heaped food on my plate.": "她往我的盘子里夹了很多食物。",
    "She heard a terrible noise, which brought her heart into her mouth.": "她听到了一些可怕的声音，这让她的心提到了嗓子眼。",
    "She heard him clattering around downstairs.": "她听到他在楼下咔嗒咔嗒地走来走去。",
    "She hesitated, uncertain how to classify herself.": "她犹豫了，不知如何定义自己。",
    "She intends to split from the band at the end of the tour.": "她打算在巡回演出结束后离开乐队。",
    "She invents fantasy lives for her own vicarious pleasure.": "她幻想过着各种奇妙的生活，从这种想象中获得乐趣。",
    "She is a consultant to the government.": "她是政府顾问。",
    "She is a creative writer with many fresh ideas.": "她是一位富有创造力的作家，有很多新颖的想法。",
    "She is a designer of extraordinary versatility.": "她是位特别多才多艺的设计师。",
    "She is a historian of military history.": "她是军事史学家。",
    "She is a leader, not a follower.": "她是领导者，不是追随者。",
    "She is a natural athlete.": "她是个天生的运动健将。",
    "She is a remarkably adroit and determined politician.": "她是一个相当干练而果断的政治家。",
    "She is a shining example to us all.": "她是我们所有人的光辉榜样。",
    "She is a strong-minded, independent woman.": "她是个意志坚强、性格独立的女人。",
    "She is a successful entrepreneur.": "她是一位成功的企业家。",
    "She is an avowed vegetarian.": "她公开声明自己是素食者。",
    "She is an expert in computer science.": "她是计算机科学方面的专家。",
    "She is capable of finishing the task alone.": "她能独自完成这项任务。",
    "She is deeply religious.": "她非常虔诚。",
    "She is hoping to win the gold medal.": "她希望赢得金牌。",
    "She is licensed to fly solo.": "她已获准单飞。",
    "She is one of the most productive artists.": "她是最多产的艺术家之一。",
    "She is reading a handbook on gardening.": "她正在阅读一本园艺手册。",
    "She is spearheading a nationwide campaign against domestic violence.": "她正在领导一场反对家庭暴力的全国性运动。",
    "She is still under investigation.": "她仍在接受调查。",
    "She is such a gregarious and outgoing person.": "她就是这样一个爱社交而且外向的人。",
    "She is sweeping with a broom.": "她在用扫帚扫地。",
    "She is taking a diploma in management studies.": "她在攻读管理学文凭课程。",
    "She is the star attraction of the show.": "她是这个节目中耀眼的明星。",
    "She is typical of the kind of girls who like smiling and are always optimistic.": "她是典型的那种爱笑的、总是保持乐观态度的女孩。",
    "She keeps the house spotless.": "她把家里收拾得一尘不染。",
    "She kept her promise to visit her aunt regularly.": "她信守诺言，定期去看望姑妈。",
    "She kept her tone light.": "她一直用温和的语气说话。",
    "She kept pressing cake on us.": "她非要我们吃蛋糕不可。",
    "She knows every student in the school.": "她认识学校里的每一个学生。",
    "She knows how to handle difficult problems.": "她知道如何处理棘手的问题。",
    "She laid her hands on her swollen belly.": "她把手放在隆起的肚子上。",
    "She leads a rich and varied life.": "她过着丰富多彩的生活。",
    "She learnt to sign to help her deaf child.": "为帮助她耳聋的孩子，她学会了手语。",
    "She left her assistant in charge.": "她委托助手来负责。",
    "She licked the honey off the spoon.": "她舔光了调羹上的蜂蜜。",
    "She licked the spoon clean.": "她把调羹舔得干干净净。",
    "She likes to skip rope as a warm-up.": "她喜欢以跳绳来热身。",
    "She lived in a college dormitory.": "她住在一幢大学宿舍楼里。",
    "She lives by honest labour.": "她靠正当的劳动生活。",
    "She longed to return to her native land.": "她渴望回到她的祖国。",
    "She looked at him expectantly.": "她满怀期望地看着他。",
    "She looked particularly lovely that night.": "她那天晚上特别妩媚动人。",
    "She looked up in surprise.": "她惊讶地抬起头。",
    "She looks a sight in that hat!": "她戴着那顶帽子，样子够滑稽的！",
    "She made a complete recovery without recourse to surgery.": "她未做手术就完全恢复了健康。",
    "She made a New Year's resolution to get in shape.": "她立下了新年决议，要改善体形。",
    "She made an emotional public appeal on her son's behalf.": "她代表儿子作了感动人心的公开呼吁。",
    "She made helpful comments on my work.": "她对我的工作提出了有益的意见。",
    "She made herself indispensable to the department.": "她成为这个部门不可缺少的一分子。",
    "She made numerous efforts to break down colour lines in public places.": "她为打破公共场所的种族界限做出过许多努力。",
    "She made remarkable progress this term.": "她这学期取得了显著进步。",
    "She makes all her own clothes.": "她的衣服都是自己做。",
    "She met his gaze without flinching.": "她毫不畏缩地与他对视。",
    "She moved swiftly to the rescue.": "她迅速赶来营救。",
    "She moves with feline grace.": "她走路时有如猫一般的优雅。",
    "She must be made to comply with the rules.": "必须让她遵守规则。",
    "She never fails to email every week.": "每周她必定发电子邮件。",
    "She opened the perfumed envelope.": "她打开了带有香味的信封。",
    "She packed one change of underwear.": "她打行李时带了一套换洗的内衣。",
    "She piled the papers in a heap on her desk, just anyhow.": "她把文件在桌上随便搁成一堆。",
    "She played a key role in the dispute.": "她在争论中起着举足轻重的作用。",
    "She played a tune on her guitar.": "她用她的吉他弹了一支曲子。",
    "She plays the organ in church.": "她在教堂负责弹奏管风琴。",
    "She popped a mint into her mouth.": "她往嘴里丢了块儿薄荷糖。",
    "She promised faithfully not to tell anyone my secret.": "她保证恪守诺言，不把我的秘密告诉任何人。",
    "She pulled out the plug and let the water drain away.": "她拔起塞子放掉了水。",
    "She pulled the curtain aside.": "她把窗帘拉向一边。",
    "She put on a velvet veil, then set out.": "她蒙上一块天鹅绒的面纱，然后出发了。",
    "She put some potatoes on to boil.": "她煮了些土豆。",
    "She put the glass down carefully.": "她小心翼翼地放下玻璃杯。",
    "She puts a lot of spin on the ball.": "她打出的球旋转得很厉害。",
    "She radiates happiness and health.": "她浑身洋溢着快乐与健康。",
    "She raked a comb through her hair.": "她用梳子梳理头发。",
    "She ran a personal best of 13.01 sec.": "她跑出了13.01秒的个人最佳成绩。",
    "She ran away with him to Mexico and espoused the revolutionary cause.": "她与他一起逃到了墨西哥，支持革命事业。",
    "She ran out into the corridor.": "她跑出来，冲进走廊。",
    "She ran swiftly over the lawn to the gate.": "她轻快地跑过草坪，来到大门口。",
    "She reads the Bible every morning.": "她每天早晨都读《圣经》。",
    "She recalled feeling like an addict when she became Instagram's most followed user in 2016.": "她回忆起自己在2016年成为 Instagram 上最受关注用户时那种“瘾君子”般的感觉。",
    "She received a mild reproof from the teacher.": "她受到了老师温和的责备。",
    "She received her degree from a famous university.": "她在一所著名大学获得了学位。",
    "She risked her own life to help a disabled woman.": "她冒着失去自己生命的危险帮助了一位残疾妇女。",
    "She said it as loudly as she dared.": "她壮着胆子大声说了出来。",
    "She sails her own yacht.": "她驾驶自己的游艇。",
    "She sang the baby to sleep.": "她唱着歌把孩子哄睡了。",
    "She sat at her loom and continued to weave.": "她坐在织布机前，继续织布。",
    'She says philosophically: "It could have been far worse."': "她泰然自若地说，“情况本来可能会糟得多。”",
    "She scribbled down her phone number and pushed it into his hand.": "她匆匆写下自己的电话号码，塞进他手里。",
    "She seemed a trifle anxious.": "她似乎有点儿焦急。",
    "She sends me a card on my birthday.": "她在我生日那天送了一张贺卡。",
    "She served in the medical corps.": "她在医务部队服过役。",
    "She set a tray down on the table.": "她把托盘放到桌上。",
    "She set out to break the world record.": "她一心努力要打破世界纪录。",
    "She set up an educational fund in memory of her mother.": "她为了纪念她的母亲而设立了一个教育基金。",
    "She showed genuine interest in the topic.": "她对这个话题表现出了真切的兴趣。",
    "She showed great courage in the face of danger.": "面对危险她表现出了巨大的勇气。",
    "She showed great perception in her assessment of the family situation.": "她对家庭状况的分析显示出敏锐的洞察力。",
    "She shrieked in fright.": "她吓得尖叫起来。",
    "She skipped happily along beside me.": "她连蹦带跳，高高兴兴地跟着我走。",
    "She slammed the door shut.": "她咣的一声把门关上了。",
    "She slipped out of the jacket and tossed it on the couch.": "她快速脱下了那件上衣，把它丢在沙发上。",
    "She specializes in computer science.": "她专攻计算机科学。",
    "She sprinkled sugar over the strawberries.": "她在草莓上撒了点糖。",
    "She spruced up for the interview.": "她为参加面试打扮了一番。",
    "She started once again on the steep upward climb.": "她再次沿着峭壁开始向上攀爬。",
    "She started to weep uncontrollably.": "她不由自主地哭了起来。",
    "She staunchly defended the new policy.": "她坚定地维护新政策。",
    "She steered the team to victory.": "她率领全队取得胜利。",
    "She stepped gracefully onto the stage.": "她步态优雅地走上舞台。",
    "She stepped up to receive her prize.": "她走上前去领奖。",
    "She stole a glance at her watch.": "她偷偷看了看表。",
    "She stood preening in their midst, delighted with the attention.": "她得意洋洋地站在他们中间，为受人瞩目而高兴。",
    "She stood there, the flowers still clutched in her hand.": "她站在那里，手里仍然紧握着花束。",
    "She stood waiting in the dim light.": "她站在昏暗的灯光下等待着。",
    "She stressed the importance of good teamwork.": "她强调了团队合作的重要性。",
    "She stuck her tongue out at me.": "她冲我吐了吐舌头。",
    "She stumbled and fell, scraping her palms and knees.": "她绊了一跤摔倒了，擦伤了双掌和双膝。",
    "She survived because of a plentiful supply of fresh water.": "她靠着充足的淡水供应活了下来。",
    "She swapped her plain suit for a girlie dress.": "她把一身朴素的套装换成了一条有女人味的裙子。",
    "She tested us on irregular verbs.": "她考了我们的不规则动词。",
    "She thought of him with affection.": "她怀着喜爱想起了他。",
    "She threw her arms around his neck.": "她张开双臂搂住他的脖子。",
    "She tied the newspapers in a bundle.": "她把报纸扎成一捆。",
    "She timed the pass perfectly.": "她传球的时机掌握得恰到好处。",
    "She told me the news herself.": "是她本人告诉我这个消息的。",
    "She took the dog for a walk around the block.": "她带着狗绕街区散步。",
    "She took the new job to further her career.": "她接受了这项新工作以进一步发展她的事业。",
    "She took up a sheet and ratcheted it into the typewriter.": "她拿起一张纸，把它塞入打字机，发出一阵“嗒嗒”的声音。",
    "She treasures her memories of those joyous days.": "她珍惜那些快乐时光的记忆。",
    "She tried her best to solve the problem.": "她尽了最大的努力解决这个问题。",
    "She tried to accustom herself to the tight bandages.": "她尝试着使自己习惯那些紧绷的绷带。",
    "She tried to convince me to join the club.": "她试图说服我加入俱乐部。",
    "She tried to hush her noisy father.": "她试图让吵吵嚷嚷的父亲安静下来。",
    "She tucked her hair (up) under her cap.": "她把头发拢起来塞进帽子里。",
    "She turned the key and the lid sprang open.": "她一拧钥匙，盖子啪地打开了。",
    "She turns 21 in June.": "她六月份满二十一岁。",
    "She tweaked his ear playfully.": "她拧他的耳朵逗着玩儿。",
    "She unfolded her tale to us.": "她向我们倾吐了她的故事。",
    "She used to be shy, but now she's outgoing.": "她过去很害羞，但现在很外向。",
    "She usually sings in the shower.": "她常常边冲澡边唱歌。",
    "She utterly failed to convince them.": "她根本没有说服他们。",
    "She viewed him with suspicion.": "她以怀疑的目光看待他。",
    "She vowed to herself that she would dedicate her life to scientific studies.": "她默默地发誓要献身于科学研究。",
    "She walked along with a spring in her step.": "她迈着轻快的步伐向前走去。",
    "She wanted to enjoy her moment of glory.": "她希望尽情享受自己的光荣时刻。",
    "She wanted to travel to broaden her horizons.": "她想旅行，以开阔眼界。",
    "She wants a room all to herself.": "她想要一个完全属于自己的房间。",
    "She wants high cohesion throughout her design.": "她希望在整个设计过程中保持高度的凝聚力。",
    "She was a keen amateur photographer.": "她是一个痴迷的业余摄影师。",
    "She was a legend in her own lifetime.": "她在世的时候就是一个传奇人物。",
    "She was a placid child who rarely cried.": "她是个温和的孩子，很少哭。",
    "She was a truly remarkable woman.": "她是一位真正非同凡响的女人。",
    "She was a very vigorous sort of person.": "她是那种精力非常旺盛的人。",
    "She was a zealous worker for charity.": "她是个热衷于慈善事业的工作者。",
    "She was actively looking for a job.": "她在积极找工作。",
    "She was an elegant and accomplished woman.": "她是位优雅的才女。",
    "She was angling for sympathy.": "她有意博取同情。",
    "She was blinded in the explosion.": "她在那场爆炸中双目失明了。",
    "She was cocooned in a private world of privilege.": "她生活在与世隔绝的特权世界里。",
    "She was conscious of the danger ahead.": "她意识到了前方的危险。",
    "She was determined to finish the race.": "她下定决心要跑完全程。",
    "She was easy-going on the whole.": "总的来说，她还是很随和的。",
    "She was eating a sandwich.": "她正在吃一个三明治。",
    "She was efficient and reliable.": "她既能干又可靠。",
    "She was extolled as a genius.": "她被誉为天才。",
    "She was full of fun and made them laugh at all sorts of odd things.": "她很有趣，能使他们对各种奇怪的事情开怀大笑。",
    "She was given every encouragement to try something new.": "她得到充分的鼓励去尝试新事物。",
    "She was granted a divorce.": "她获准离婚。",
    "She was humming a merry little tune.": "她轻轻地哼着一首欢快的小曲儿。",
    "She was in her studio again, painting onto a large canvas.": "她又在她的工作室里了，在一块大帆布上画画。",
    "She was like a princess in a fairy tale.": "她像童话故事里的一位公主。",
    "She was never one to criticize.": "她是个从不爱批评人的人。",
    "She was not going to give up her hard-won freedom so easily.": "她不会这么轻易地放弃得来不易的自由。",
    "She was not only intelligent but also very musical.": "她不仅聪明，而且极具音乐天分。",
    "She was obviously in distress after the attack.": "她受到攻击后显然很痛苦。",
    "She was on a wait list for a liver transplant.": "她的名字当时在肝移植等候者名单上。",
    "She was organizing and running a large household, a position of trust which was generously paid.": "她那时正在照管一个大家庭，那是一个报酬优厚的要职。",
    "She was pretty and young, in a loose smocked sundress.": "她年轻貌美，身着一件宽松的缩褶太阳裙。",
    "She was proud that her daughter had so much talent.": "女儿这么有天赋令她喜不自胜。",
    "She was radiant with health.": "她身体健康，容光焕发。",
    "She was rewarded for her efforts with a cash bonus.": "她因自己所作的努力而得到一笔奖金。",
    "She was rich, beautiful and seemingly ageless.": "她富有漂亮，而且看起来永不显老。",
    "She was so young, so unworldly.": "她那样年轻，那样不谙世事。",
    "She was the first deaf and blind university graduate.": "她是第一位又聋又盲的大学毕业生。",
    "She was then hooked up to an IV drip.": "接着就给她接上了静脉滴注。",
    "She was twiddling the ring on her finger.": "她摆弄着手指上的戒指。",
    "She was very proficient in music.": "她非常精通音乐。",
    "She was walking backward on the walkway.": "她正在人行道上向后走。",
    "She was wearing a flowered cotton dress.": "她身着一件印花棉布裙。",
    "She was wearing an outfit she'd bought the previous day.": "她穿着前一天买的一套服装。",
    "She watched the kids playing in the yard.": "她看着孩子们在院子里玩。",
    "She waved a friendly greeting.": "她友好地挥手致意。",
    "She weighed out a kilo of flour.": "她称出一千克面粉。",
    "She welcomes constructive criticism.": "她欢迎建设性的批评意见。",
    "She went to a lot of trouble to find the book for me.": "她不辞劳苦把书给我找到了。",
    "She whipped the mask off her face.": "她刷地一下子把脸上的面具摘掉了。",
    "She will be away for the indefinite future.": "她将离开一段时间，期限不定。",
    "She will have her own viewpoint on the matter.": "她对这个问题会有她自己的看法。",
    "She will not disappoint them.": "她不会让他们失望。",
    "She wishes to pursue a medical career.": "她希望从事医学工作。",
    "She woke up with a raging thirst and a headache.": "她醒来后，感到头痛，口渴难忍。",
    "She won 58.8% of the ballot.": "她赢得了投票总数的58.8%。",
    "She won a silver medal in the high jump.": "她跳高得了银牌。",
    "She wore an elegant dress.": "她穿了一条优雅的连衣裙。",
    "She works in personnel.": "她在人事部工作。",
    "She writes a lot of contemporary music for people like Whitney Houston.": "她为惠特尼·休斯敦等人创作大量当代音乐作品。",
    "She wrote a textbook on international law.": "她写了一本国际法的教科书。",
    "She wrote him several poems.": "她为他写了几首诗。",
    "She wrote in an original and highly erudite style.": "她的写作风格具原创性且十分博学。",
    "She'd blossomed into a self-confident young woman.": "她已出落成一个自信的年轻女性。",
    "She'd got him by the collar.": "她抓住了他的衣领。",
    "she'd like to see psychology cafes all over France.": "她希望能在法国各地都看到心理学咖啡馆。",
    "She'll be racing for the senior team next year.": "明年她将参加高级组别的比赛。",
    "She's a black belt in judo.": "她是柔道黑带高手。",
    "She's a bright kid.": "她是个聪明孩子。",
    "She's a sensible sort of person.": "她属于那种通情达理的人。",
    "She's a tough lady.": "她是个能吃苦耐劳的女士。",
    "She's a very attractive woman.": "她是个非常迷人的女子。",
    "She's a very capable speaker.": "她是一个非常有能力的演说者。",
    "She's a widow now.": "她现在是一个寡妇。",
    "She's all fired up about her new job.": "她对新工作充满热情。",
    "She's always full of energy.": "她总是充满活力。",
    "She's an experienced rider.": "她是位有经验的骑手。",
    "She's doing a terrific job.": "她活儿干得真棒。",
    "She's good at art and design.": "她擅长美术和设计。",
    "She's got nothing beyond her state pension.": "除了政府发的养老金外，她什么都没有。",
    "She's great at chess.": "她国际象棋下得很好。",
    "She's grown into quite an individual.": "她已经长成了一个相当有个性的人。",
    "She's had laser surgery on her eye.": "她做了眼部激光手术。",
    "She's his junior by four years.": "她比他小四岁。",
    "She's in kindergarten now.": "她现在在上幼儿园。",
    "She's interested in cinema.": "她对电影艺术很感兴趣。",
    "She's just given birth to a baby girl.": "她刚刚生下一个女婴。",
    "She's my cousin.": "她是我的表妹。",
    "She's no slouch on the guitar.": "她是弹吉他的好手。",
    "She's not a political animal.": "她不是搞政治的那种人。",
    "She's our representative in France.": "她是我们公司驻法国的销售代表。",
    "She's perfectly safe, I can assure you.": "我可以向你保证，她绝对安全。",
    "She's ready to learn simple addition and subtraction.": "她准备学习简单的加法和减法。",
    "She's ready to start anew.": "她准备好重新来过。",
    "She's really fun to be with.": "和她在一起真开心。",
    "She's really hot stuff at tennis.": "她的确是网球高手。",
    "She's still battling with a knee injury.": "她还在同膝部的伤痛作斗争。",
    "She's tall, blond, and drop-dead gorgeous.": "她身材高挑，一头金发，简直美极了。",
    "She's the fashion designer of the moment.": "她是当前最红的时装设计师。",
    "She's their only daughter.": "她是他们的独生女。",
    "She's upstairs getting ready.": "她在楼上做准备。",
    "She's very active, considering her age.": "就她的年龄来说，她是十分活跃的。",
    "She's very keen to learn about Japanese culture.": "她渴望学习日本文化。",
    "She's won several cups for skating.": "她已多次荣获滑冰比赛的奖杯。",
    "Sherlock was a male baboon who, at the age of twenty-four, was about ninety in human terms.": "夏洛克是一头二十四岁的雄性狒狒，按人类年龄来算，它已有九十岁。",
    "Sherry is black, tall, slender and soft-spoken.": "谢里是黑人，个头高挑，身材苗条，说话柔声细气。",
    "Should I call him and apologize?": "我是不是应该打电话向他道歉？",
    "Should they have explicit permission?": "他们应该有明确的许可吗？",
    "Should we just embarrass them a bit?": "我们应该让他们尴尬一下吗？",
    "Sickness is not weakness. We must fight back!": "生病不是虚弱，我们要还击病魔！",
    "Signs of danger abound, but like the proverbial slow-boiling frog, we seem unable to rouse ourselves.": "危险的迹象比比皆是，但就像谚语中说的“温水煮青蛙”，我们似乎无法唤醒自己。",
    "Silence must not always be read as consent.": "不要总是将沉默理解为同意。",
    "Similar trends are observable in mainland Europe.": "类似的趋势在欧洲大陆也能见到。",
    "Simon is level-headed and practical.": "西蒙头脑冷静，讲求实际。",
    "Simple antibiotics are effective against this organism.": "普通的抗生素就能够有效地抑制这种微生物。",
    "Simpson's much vaunted discoveries are in fact commonplace in modern sociology.": "辛普森的那些被过分称赞的发现在现代社会学中实际上是老生常谈。",
    "Since she retired she's kept herself very busy.": "自从退休后，她一直没闲着。",
    "Since the Han and Tang Dynasties, Chinese copper coins and banknote began to be copied by various neighboring states.": "自汉唐以来，中国的铜钱和纸币开始被周边各国复制。",
    'Since then, however, land has become more valuable, not just for timber but for providing "environmental services" such as flood control, climate change measures and amenity.': "但是从那时起，土地变得越来越有价值，不仅是因为伐木业，而且因为它所提供的“环境服务”，例如控制洪水，气候调节措施和便利设施。",
    "Singing can create a sense of well-being.": "唱歌能产生一种幸福感。",
    "Single parents tend to grant more independence to their children than other parents do.": "单亲父母往往比其他父母给予孩子们更多的自主性。",
    "Sir, you have fourteen clubs.": "先生，您有十四根球杆。",
    "Skill comes only with practice, patience, and persistence.": "只有通过练习、耐心和坚持不懈才能获得技能。",
    "Skim the jam and let it cool.": "撇去果酱上的浮沫，让它冷却。",
    "Slowly the awful truth dawned.": "可怕的事实慢慢地清晰起来。",
    "Small children have a short attention span.": "幼儿注意力持续时间短。",
    "Small coastal towns dot the landscape.": "海滨小镇到处都是。",
    "Smart journalists know, moreover, that there are no stupid questions.": "而且，聪明的新闻工作者知道，没有愚蠢的问题。",
    "Smile doesn't cost a cent.": "微笑不用花费分文。",
    "Smile is a universal language.": "微笑是全世界通用的语言。",
    "Smoke was curling up the chimney.": "烟顺着烟囱缭绕升起。",
    "Smoking can seriously damage your health.": "吸烟会严重损害你的健康。",
    "Snip, snip, went the scissors.": "剪刀咔嚓咔嚓地剪着。",
    "So economy of expression is foremost.": "因此，简洁有力的表达是最重要的。",
    "So why would animals evolve a characteristic that seems to endanger them?": "那么，为什么动物会进化出一种似乎会危及它们自身的特性呢？",
    "SO2 is a colourless gas with a sharp odour.": "二氧化硫是一种无色气体，具有强烈的气味。",
    "Social acceptance is important for most young people.": "对大多数青年来说，为社会所接纳很重要。",
    "Social imbalance worries him more than inequity of income.": "社会失衡比收入不公平更令他担忧。",
    "Social norms are primitive and elemental.": "社会规范是原始的、基本的。",
    "Societies need to develop highly adaptive behavioural rules for survival.": "社会要生存需要建立有高度适应性的行为准则。",
    "Solar energy is clean and renewable.": "太阳能既清洁又可再生。",
    "Solar storms aimed at Earth come in three stages, not all of which occur in any given storm.": "扑向地球的太阳风暴分三个阶段，但并不是所有的阶段都发生在特定的风暴中。",
    "Solomon excelled in wisdom.": "所罗门智慧过人。",
    "Some adjustment of the lens may be necessary.": "可能需要调整一下镜头。",
    "Some animals roll themselves into a ball for protection.": "有些动物蜷缩成一团以保护自己。",
    "Some are critical to a new understanding of our past.": "其中一些对于重新理解我们的过去至关重要。",
    "Some barrels are red with a white candy stripe on the sides.": "有些桶是红色的，边上有白色的糖果条纹。",
    "Some fruits freeze better than others.": "有些水果比其他的适宜于冷藏。",
    "Some individual investors exulted at the record.": "一些个人投资者为这一记录欢欣鼓舞。",
    "Some of their biochemistry applications are with another Professor at MIT, Alice Ting, and her lab.": "他们的一些生物化学应用与麻省理工学院的另一位教授 Alice Ting 和她的实验室有关。",
    "Some of these bacteria are actually good for you.": "实际上，这些细菌有的对你有益。",
    "Some of these textile innovations are appearing on the catwalk.": "这些纺织品创新正在登上时装表演的舞台。",
    "Some people are genetically predisposed to diabetes.": "有些人因遗传因素而易患糖尿病。",
    "Some people hooted in disgust.": "有些人厌恶地大声嚷嚷。",
    "Some politicians want more liberal trade relations with Europe.": "有些政治家想与欧洲大陆建立更加自由的贸易关系。",
    "Someday I'll be a pilot.": "将来有一天我将成为一名飞行员。",
    "Someone allergic to milk is likely to react to cheese.": "对牛奶过敏的人可能会对奶酪也有不良反应。",
    "Someone was beating a drum.": "有人在敲鼓。",
    "Someone who lacks staying power and persistence is unlikely to make a good researcher.": "缺乏耐力和毅力的人不可能成为一个出色的研究人员。",
    "Sometime during the next six months, we believe you will overhear a stranger at a restaurant talking about investing into gold.": "未来半年的某些时候，我们相信你将无意中听到一个陌生人在餐厅里谈论投资黄金。",
    "Sometimes expensive drugs or other treatments can be economical in the long run.": "有时昂贵的药物或其他疗法从长远来看是省钱的。",
    "Sometimes something that makes no sense, is completely off topic, or just utterly stupid gets the best laughs.": "有时那些不可理喻、与主题完全无关或极其愚蠢的东西却博得最多的笑声。",
    "Sophistry cannot alter history.": "诡辩改变不了历史。",
    "Sorry—I burnt the toast.": "抱歉—我把面包烤煳了。",
    "Sound engineers utilize a range of techniques to enhance the quality of the recordings.": "音响工程师利用一系列的技术来提高录音质量。",
    "South American women use the fruit to nourish their skin and hair.": "南美洲的妇女都用这种水果来滋养她们的皮肤和头发。",
    "Spanish is on the curriculum.": "西班牙语已纳入课程内容。",
    "Staff are suffering from low morale.": "员工士气低落。",
    "Staff respond well to her unbuttoned style of management.": "职工对她洒脱的管理风格反应很好。",
    "Steam puffed out.": "蒸汽向外喷出。",
    "Stepfamilies are rapidly becoming the norm, not the exception.": "重组家庭正迅速变得司空见惯，不再是个例外。",
    'Sterling reflected on this "put up or shut up" proposition.': "斯特林认真思考了一下这个“要么说话，要么闭嘴”的提议。",
    "Sticking with the example of the entrepreneurial venture, numbers are your best friend.": "以创业企业为例，数字是你最好的朋友。",
    "Still let us be hopeful.": "还是让我们满怀希望吧。",
    "Stir the pork until it turns white all the way through.": "搅拌猪肉直到完全变白为止。",
    "Stop saying I wish and start saying I will.": "不要再说“我希望 ”，开始说“我会 ”。",
    "Stop thinking and start doing.": "停止思考，开始行动。",
    "Stress may act as a trigger for these illnesses.": "压力也许是引发这些疾病的一个原因。",
    "Students are asked to prepare material in advance of each weekly seminar.": "要求学生为每星期一次的研讨班预先准备好材料。",
    "Students are categorized as novice, intermediate, or advanced.": "学生分为新生、中级生或高级生。",
    "Students can access the library database from home.": "学生在家就能访问图书馆的数据库。",
    "Studies have also linked employee volunteer programs with more productive employees.": "研究还发现，员工志愿服务项目与提高员工工作效率息息相关。",
    "Stunt people must resemble the stars they stand in for.": "特技演员必须和他们所替身的明星长相相似。",
    "Success comes from joint efforts.": "成功源于共同努力。",
    "Success in sport is a source of national pride.": "体育成就是民族光荣的源泉。",
    "Success was within her grasp.": "她有把握获得成功。",
    "Successful travel is partly a matter of keeping one step ahead of the crowd.": "成功的旅游在某种程度上就是避开众人。",
    "Such a custom still exists in some villages.": "一些村庄至今仍保留着这样的习俗。",
    "Such learning methods encourage too great a reliance upon the teacher.": "这样的学习方法会造成对老师的过分依赖。",
    "Such measures are desirable, if not essential.": "这些措施即使不是必要，也是可取的。",
    "Suddenly a bolt of lightning crackled through the sky.": "突然，一道闪电划破天空。",
    "Suddenly she dashed down to the cellar.": "她猛地朝地窖冲过去。",
    "Sue got a sympathetic round of applause.": "苏获得了一阵同情的掌声。",
    "Sue spread the map out on the floor.": "休在地板上摊开地图。",
    "Sunday is the only day when I can relax.": "星期天是我唯一能放松的一天。",
    "Superhero films capture this desire perfectly.": "超级英雄电影完美地捕捉了这种渴望。",
    "Surgeons siphoned off fluid from his left lung.": "外科医生用虹吸管从他的左肺吸出液体。",
    "Swallows migrate south in winter.": "燕子在冬天迁徙到南方。",
    "Swimming on a hot day is sheer bliss.": "热天游泳是天大的乐事。",
    "Sylvie was a simple-minded romantic.": "西尔维是个天真浪漫的人。",
    "Take as much time as you like.": "你想花多少时间就花多少时间。",
    "Take every precaution to prevent the flag from becoming soiled.": "要采取一切预防措施，以防旗帜被弄脏。",
    "Take him home and bind his wounds.": "带他回家，包扎他的伤口。",
    "Take me for your bridegroom, for I love you.": "让我做你的新郎，因为我爱你。",
    "Take some time and observe how you value yourself and what you do.": "花时间去观察一下你自己以及你所做工作的价值。",
    "Take waterproof clothing – Oregon weather is unpredictable.": "带上防水的衣物吧–俄勒冈州的天气总是难以预测。",
    "Take your digital camera and enjoy the great sights here.": "带上你的数码相机，欣赏这里的美景吧。",
    "Take your time to search for something that you want.": "花点时间去寻找你想要的东西吧。",
    "Take your time—there's no hurry.": "悠着点—不用急。",
    "Tango is a passionate dance, which brings the dancers together in a way words can't express.": "探戈是一种充满激情的舞蹈，它以一种无以用言语表达的方式把舞者聚集在一起。",
    "Tanya's hands rippled over the keyboard.": "坦尼娅的双手在键盘上起伏摆动。",
    "Tao is the abstract origin of everything.": "“道”是万物的抽象起源。",
    "Tax cuts will boost consumer confidence after the recession.": "减税将增强消费者在经济衰退后的信心。",
    "Teachers should inspire all students to think creatively.": "老师应该激励所有学生发挥创造性思维。",
    "Teachers will be asked to fill in a questionnaire.": "教师们将被要求填写一份调查问卷。",
    "Teaching children requires patience.": "教孩子需要耐心。",
    "Teamwork is a key feature of the training programme.": "团队合作是这项训练计划的重要特点。",
    "Tears poured down his cheeks.": "眼泪顺着他的面颊簌簌地落下。",
    "Ted began reading at two, and by four, he had known a lot about many subjects from astronomy to zoology.": "泰德两岁就开始读书，四岁时就知道许多知识，从天文学到动物学都有所了解。",
    "Television has transformed the size and social composition of the audience at great sporting occasions.": "电视改变了大型体育赛事观众的数量及其社会构成。",
    "Television is an attractive medium for advertising because it delivers mass audiences to advertisers.": "电视是一种很有吸引力的广告媒介，因为它为广告商带来大量的观众。",
    "Tell him to play in her backyard.": "让他在她的后院玩。",
    "Ten men compose the committee.": "委员会由十人组成。",
    "Test takers with disabilities may request additional time to read the passage and write the response.": "残障考生可以要求额外的时间来阅读文章并写出答案。",
    "Thailand has become the tourist mecca of Asia.": "泰国已经成为亚洲旅游胜地。",
    "Thank God you're safe!": "谢天谢地，你平安无事！",
    "Thank goodness that's over!": "谢天谢地，事情总算过去了！",
    "Thank you very much for your cooperation.": "非常感谢您的合作。",
    "Thanks to a hot spring almost 40m below ground, the temperature of the lake never dips below 23C.": "得益于地下40米深处的温泉，即使在冬天，湖水的温度也从未低于23摄氏度。",
    "Thanks, but I think I can handle it.": "谢谢，不过我认为我能处理这件事。",
    "Thanks. I'm going to pass on dessert, if you don't mind.": "谢谢，您若不介意，我就免了饭后甜点吧。",
    "Thanksgiving Day is on the fourth Thursday of November.": "感恩节在十一月的第四个星期四。",
    "That back tyre needs changing.": "那个后轮胎需要更换。",
    "That change led to the now ubiquitous silicon chip.": "这个变化造就了今天无处不在的硅芯片。",
    "That child has a very active imagination.": "那个小孩想象力十分丰富。",
    "That electric bulb is very bright.": "那个灯泡很亮。",
    "That first day was weird.": "第一天很奇怪。",
    "That fisherman is waving at us.": "那个渔夫在向我们挥手。",
    "That grain—and the water needed to grow it—could be consumed by people instead.": "这些谷物以及种植它们所需的水可以转而供人类消费。",
    "That incident sparked it off.": "那一事件引发了它。",
    "That is one electron volt.": "就是一单位的电子伏特。",
    "That long skeletal structure suggests that it was aquatic.": "这种长长的骨骼结构表明它是水生动物。",
    "That match was a classic.": "那场比赛堪称经典。",
    "That photo doesn't do you justice.": "那张照片不如你本人好看。",
    "That salesman is a real crook.": "那推销员真是个骗子。",
    "That sausage doesn't smell right.": "这香肠闻起来不对劲。",
    "That seems so bizarre.": "看起来好奇怪。",
    "That smell reminds me of France.": "这股气味使我想起了法国。",
    "That was a pretty dumb thing to do.": "做那样的事太愚蠢了。",
    "That was real crocodile skin.": "那是真正的鳄鱼皮。",
    "That was the luckiest escape of my life.": "那次逃脱是我一生中最大的幸运。",
    "That wasn't bad for a first attempt.": "第一次尝试，还算不错。",
    "That would be a severe setback.": "那将会是一个严重的挫折。",
    "That would prolong the detriment of the crisis to all members.": "这将会延长此次危机对所有成员的损害。",
    "That, too, explains the heavy Washington presence at this year's show, as these new technologies intrude upon heavily regulated areas.": "这也解释了为什么在今年的展会上华盛顿有很多人参加，因为这些新技术侵入了受到严格监管的领域。",
    "That's a jazzy tie you're wearing.": "你系的那条领带太艳丽了。",
    "That's a jolly good idea.": "那是个绝妙的主意。",
    "That's a phenomenon worth talking about.": "这才是一个值得讨论的现象。",
    "That's a philosophy I could live by.": "那就是我所信奉的人生哲学。",
    "That's a super idea.": "那是个超好的想法。",
    "That's an insult to students.": "这对学生而言是一种侮辱。",
    "That's definite then, is it?": "那么，那是确切的了，是吗？",
    "That's fantastic! The work is just helping out with data input.": "那太棒了！这项工作只是帮助输入资料而已。",
    "That's gross earnings, I assume.": "我想，那就是总收入。",
    "That's his shortcoming.": "那是他的缺点。",
    "That's key to understanding planet formation.": "这是理解行星形成的关键。",
    "That's okay, I can manage.": "没关系，我能行。",
    "That's the best movie I've ever seen!": "那是我看过的最棒的电影！",
    "That's the trick!": "那就是诀窍！",
    "That's what a keystone species does in an ecosystem.": "那就是拱顶石物种在生态系统中的作用。",
    "That's why I think we have to revolutionize our concept of movie showing.": "这就是我认为我们必须彻底改变电影放映的概念的理由。",
    "The 1980s were indeed boom years.": "20世纪80年代确实是繁荣的时代。",
    "The 19th century was the heyday of steam railways.": "19世纪是蒸汽机车鼎盛的时代。",
    "The academy is far more inclusive now than it used to be.": "该学院如今比过去更为兼收并蓄。",
    "The activities help children to develop a sense of their own worth.": "这些活动有助于儿童培养自身的价值感。",
    "The advantages far outweigh the disadvantages.": "利远大于弊。",
    "The advertising campaign packs quite a punch.": "这次广告造势产生了相当大的影响。",
    "The aerial doesn't look very secure to me.": "我看这天线不太牢固。",
    "The agency is more concerned with making arty ads than understanding its clients' businesses.": "这家代理商更关心制作附庸风雅的广告而不是理解其客户的生意。",
    "The agreement is a major step toward peace.": "这项协议是走向和平的一大步。",
    "The aid appeal has galvanized the country's business community.": "这份援助呼吁已使该国的商界采取行动。",
    "The aim of the series is both to entertain and inform.": "这个系列节目旨在集知识和娱乐为一体。",
    "The aims of the organization are wholly peaceful.": "这个组织的宗旨完全是追求和平。",
    "The air was sweet and pure.": "空气清新而纯净。",
    "The aircraft overshot the runway.": "飞机冲出了跑道。",
    "The aircraft was a delight to fly.": "驾乘这种飞机是一件乐事。",
    "The airhostess assured the passenger that nothing was wrong with the plane.": "空姐向乘客保证飞机一切正常。",
    "The airline has a good safety record.": "这家航空公司的安全情况一向很好。",
    "The airplane had dual controls.": "这架飞机有两套操纵装置。",
    "The aisle was floored with ancient bricks.": "过道由古旧的砖块铺就。",
    "The AIX page replacement daemons scan memory a page at a time to find pages to evict in order to free up memory.": "AIX分页替换守护进程一次扫描内存的一个分页，找出要回收的分页以释放内存。",
    "The aluminium body is 12% lighter than if built with steel.": "用铝制作比用钢制作重量要轻12%。",
    "The ambitious project was completed in only nine months.": "这个宏大的项目在仅仅9个月之内就完成了。",
    "The ancients conceived the earth as afloat in water.": "古人认为地球漂浮在水里。",
    "The angel appeared unto him in a dream.": "在梦中天使出现在他面前。",
    "The anger he felt is manifest in his paintings.": "他的愤怒明显地表现在他的绘画之中。",
    "The animal is hunted for its fur.": "狩猎这种动物是为了获取其毛皮。",
    "The answers are subjective.": "这些答案是很主观的。",
    "The ant is eating leaves.": "有一只蚂蚁正在吃树叶。",
    "The apartment was spick-and-span.": "这套公寓非常干净整洁。",
    "The approximate cost varies from around $150 to $250.": "大致的费用在$150至$250之间不等。",
    "The architect stepped back to admire his handiwork.": "建筑师向后退了退，欣赏着自己的作品。",
    "The area was struck by an outbreak of cholera.": "那一地区爆发了霍乱。",
    "The arrow pierced his shoulder.": "箭头射入他的肩膀。",
    "The article served as a useful starting point for our discussion.": "这篇文章成了我们展开讨论的良好起点。",
    "The article was moderate in tone and presented both sides of the case.": "这篇文章的基调是温和的，对争论双方的意见都予以表达。",
    "The artifact could provide insights about how ancient Greek kingdoms were organized and administered.": "该人工制品可以提供关于古希腊王国是如何组织和管理的见解。",
    "The artist has painted the scene from various viewpoints.": "那位画家从各种角度把这一景色画了下来。",
    "The artist used paper to create a beautiful bird.": "艺术家用纸做了一只漂亮的鸟。",
    "The artist's use of contrast is masterly.": "这位艺术家娴熟地运用了明暗对比。",
    "The atmosphere began to depress me.": "气氛开始使我感到压抑。",
    "The atmosphere was electric.": "气氛很热烈。",
    "The attendance was encouragingly high.": "出席人数之多令人振奋。",
    "The attorney may present evidence as well as witnesses.": "律师可以出示证据，也可以提请证人作证。",
    "The audience cheered and clapped.": "观众又是喝彩又是鼓掌。",
    "The audience clapped loudly at the end of the show.": "演出结束时，观众热烈鼓掌。",
    "The audit process can query this key.": "审计过程可以查询这个键。",
    "The auditorium pulsed with excitement.": "礼堂里洋溢着热烈的气氛。",
    "The author is a seasoned academic.": "作者是位经验丰富的大学教师。",
    "The author is adept in depicting vast scenes.": "作者很善于描写宏大的场面。",
    "The author points out that how to understand the basic principles of Marxism and how to establish a scientific system of these principles are issues worthy of further studies.": "作者指出，如何理解马克思主义基本原理，以及如何为这些原理建立科学的体系，都是值得进一步研究的问题。",
    "The author skilfully draws together the different threads of the plot.": "作者娴熟地把情节的各种线索串联在一起。",
    "The automatic doors slid open.": "自动门慢慢开了。",
    "The average Los Angeles commute is over 60 miles a day.": "洛杉矶平均通勤路程每天超过60英里。",
    "The baby had dark eyes and dark curls.": "那婴孩长着深色的眼睛和深色的鬈发。",
    "The baby whale develops a thick layer of blubber to protect it from the cold sea.": "幼鲸长出一层厚脂肪以抵御冰冷的海水。",
    "The back of my shoe is rubbing.": "我的鞋后跟磨脚。",
    "The back wheels spun and the van spurted up the last few feet.": "后轮旋转起来，小货车冲过了最后几英尺。",
    "The ball glanced off the post into the net.": "球击中门柱后弹入网内。",
    "The ball swerved into the net.": "球在空中划了一条弧线，进了球门。",
    "The balloon went pop.": "气球砰的一声爆了。",
    "The banana smells good.": "这个香蕉闻起来很香。",
    "The band became a sensation overnight.": "一夜之间，这支乐队名声大振。",
    "The band has a huge following in Italy.": "这个乐队在意大利有一大批热心的追随者。",
    "The band is on tour in France.": "这支乐队正在法国巡回演出。",
    "The band is still an innovative force in music.": "该乐队仍是音乐界的一支创新力量。",
    "The band struck up the wedding march.": "乐队演奏起了婚礼进行曲。",
    "The basic unit of society is the family.": "社会的基本单位是家庭。",
    "The basis of a good marriage is trust.": "美满婚姻的基础是信赖。",
    "The bathroom floor was awash.": "浴室地板浸在水中。",
    "The bay glittered in the sunshine.": "海湾在阳光下闪闪发光。",
    "The beach was nearly empty.": "海滩几乎是空荡荡的。",
    "The Beatles don't exist anymore but their music will live in everyone forever.": "披头士乐队已经不在，但他们的音乐将永远存在于每个人心中。",
    "The beautiful scenery attracts many tourists.": "美丽的风景吸引了许多游客。",
    "The bench had a rough wooden table in front of it.": "那长椅前有张粗糙的木桌。",
    "The best defense is to attack.": "进攻是最好的防御。",
    "The best equipment is costly but is well worth the outlay.": "最好的设备花费大，但这种开支很值得。",
    "The big companies dominate the lower price points.": "大公司在低端价格领域占主导地位。",
    "The bill creates an oversight board with the authority to investigate and punish accounting firms.": "该法案创建了一个有权调查并处罚会计师事务所的监督委员会。",
    "The bird escaped from the cage.": "那只鸟从笼子里逃了出来。",
    "The bird fanned out its tail feathers.": "这只鸟把尾羽展成扇形。",
    "The biscuit is crisp.": "这种饼干是脆的。",
    "The blade of the knife glinted in the darkness.": "刀刃在黑暗中亮了亮。",
    "The blast burst Ollie Williams' eardrum.": "爆炸声震破了奥利·威廉斯的耳鼓。",
    "The blow chipped the woman's tooth.": "这一击把那个女人的牙齿打掉了一小块。",
    "The board unanimously approved the project last week.": "董事会上周一致同意批准了这个项目。",
    "The boat chugged down the river.": "小船突突地沿江而下。",
    "The boat was beginning to sink fast.": "那艘船开始迅速下沉。",
    "The body is as strong as an ox.": "身体壮得像头牛。",
    "The boiled potato was mealy.": "这个煮土豆干巴巴的。",
    "The boiler uses solid fuel.": "这个锅炉烧固体燃料。",
    "The boiling point of water is 100 degrees centigrade.": "水的沸点是摄氏100度。",
    "The bolt clicked into place.": "门闩咔嗒一声插上了。",
    "The bomb has been safely disposed of.": "炸弹已安全处理。",
    "The book is available in the school library.": "学校图书馆可以借到这本书。",
    "The book is the fruit of years of research.": "这本书是多年研究的成果。",
    "The book shows only a superficial understanding of the historical context.": "这部书表现出对历史背景肤浅的理解。",
    "The book transports you to another world.": "这本书会把你带到另一个世界。",
    "The Bow Brook forms the western boundary of the wood.": "鲍溪成了树林的西边界。",
    "The box is too heavy for me to carry.": "这箱子太重了，我搬不动。",
    "The boxer jabbed at his opponent.": "拳击手向对手猛击。",
    "The boy cleared the fence in one leap.": "男孩一跃跳过了篱笆。",
    "The boy had the presence of mind to turn off the gas.": "那男孩子镇定地关掉了煤气。",
    "The boy was suffering from a bowel obstruction.": "那男孩当时在受肠梗阻之苦。",
    "The boy was wearing rubber-soled shoes.": "这个男孩儿穿着橡胶底的鞋。",
    "The brake pedal had just snapped off.": "制动踏板刚才突然断裂了。",
    "The brave firefighter saved the child.": "勇敢的消防员救了那个孩子。",
    "The breakdown in talks represents a temporary setback in the peace process.": "谈判破裂意味着和平进程暂时受阻。",
    "The bride looked radiant.": "新娘看上去满面春风。",
    "The bridge is a triumph of modern engineering.": "这座桥是现代工程的一大成就。",
    "The brochure is full of unconscious humour.": "这本小册子妙趣横生。",
    "The building does not conform with safety regulations.": "这座建筑物不符合安全条例。",
    "The building is an ornament to the city.": "这座建筑物为整个城市增色不少。",
    "The building is of historical importance.": "这栋建筑有重要的历史研究价值。",
    "The building is part of our national heritage.": "这个建筑是我们民族遗产的一部分。",
    "The building soared above us.": "在我们眼前，那座大楼巍然高耸。",
    "The building was designed by a young architect.": "这座建筑由一位年轻的建筑师设计。",
    "The bulk of the text is essentially a review of these original documents.": "正文的大部分基本上是对这些原始文献的回顾。",
    "The bumper absorbs shock on impact.": "遇到撞击时保险杠能减轻震动。",
    "The burnt coil should be renewed.": "烧穿的线圈应换新的。",
    "The butterfly fluttered from flower to flower.": "蝴蝶在花丛中飞来飞去。",
    "The cabinet rallied behind the Prime Minister.": "内阁团结一致支持首相。",
    "The cage smelled of excrement.": "这个笼子闻起来有粪便味。",
    "The calf lapped up the bucket of milk.": "牛犊把那桶牛奶津津有味地喝光了。",
    "The calibre of teaching was very high.": "教学质量非常高。",
    "The camp is for youngsters aged 8 to 14.": "这次夏令营是为8至14岁的少年儿童安排的。",
    "The Canadian delegate offered no reply.": "那位加拿大代表没给答复。",
    "The canal is open to shipping.": "运河可以通航了。",
    "The captain keeps a log.": "船长记航海日志。",
    "The car has been criticized for its outdated body styling.": "这种轿车因其过时的车身式样而受到批评。",
    "The car is registered in my name.": "这辆车是用我的名字登记的。",
    "The car was in first-class condition.": "当时车子处于最佳状态。",
    "The car was in fourth gear.": "那辆汽车处于第4挡。",
    "The cargo was hoisted aboard by crane.": "货物由起重机吊上了船。",
    "The carpet had a silvery sheen to it.": "地毯有种银色的光泽。",
    "The cart began its gradual ascent up the hill.": "运货马车开始缓缓上山。",
    "The cashier fell asleep again.": "出纳员又睡去了。",
    "The castle is steeped in history and legend.": "这座城堡充满着历史和传奇色彩。",
    "The castle is well worth a visit.": "这座城堡很值得参观。",
    "The cat licked up the milk.": "猫把牛奶舔光了。",
    "The ceiling was grey and cracked.": "该天花板是灰色并有裂缝的。",
    "The ceremony reproduced procedures of traditional spring Confucius fete as are recorded in the Confucian classics.": "这场仪式再现了儒家典籍中记载的传统春季祭孔礼仪。",
    "The ceremony was disrupted by unprecedented heckling and slogan-chanting.": "典礼因前所未有的起哄和口号声而中断。",
    "The ceremony went off without a hitch.": "仪式进行得很顺利。",
    "The chambermaid spoke little English, so her husband came with her to interpret.": "那个女服务员几乎不会说英语，所以她丈夫来给她作口译。",
    "The changes made the company leaner and more competitive.": "改革使公司更精干，更有竞争力。",
    "The chapter headings are useful signposts to the content of the book.": "章节标题有助于了解书的内容。",
    "The charity does a lot of good.": "这家慈善机构做很多善事。",
    "The charter proclaimed that all states would have their own government.": "宪章规定，各州皆允建立各自的政府。",
    "The chemical companies had amalgamated into a vast conglomerate.": "这些化学公司已经合并成了一个巨型企业集团。",
    "The chemicals on shoes can deteriorate air quality.": "鞋子上的化学物质会恶化空气质量。",
    "The chick will soon feather out.": "这只小鸡很快就要长羽毛了。",
    "The child was clutching a doll in her hand.": "女孩手里紧紧抱着一个玩具娃娃。",
    "The children are already learning to multiply and divide.": "孩子们已经开始学习乘法和除法了。",
    "The children behaved well at the party.": "孩子们在聚会上表现得很好。",
    "The children can't wait for Christmas to come.": "孩子们盼着圣诞节快点到来。",
    "The children lead me through the maze of alleys to the edge of the city.": "孩子们领着我穿过曲径小巷，来到了城市边缘处。",
    "The children were waiting for placement in a foster care home.": "孩子们正在等待被安置到寄养家庭里。",
    "The children, although not related to us by blood, had become as dear to us as our own.": "这些孩子，虽然和我们没有血缘上的亲属关系，也变得像我们亲生的一样亲了。",
    'The chorus was singing "The Ode to Joy."': "合唱团那时正在唱着《欢乐颂》。",
    "The Church has a duty to condemn violence.": "基督教会有义务谴责暴力。",
    "The city is dotted with small lakes, natural and artificial.": "这座城市满是天然和人造的小湖泊。",
    "The city is famous for its beautiful gardens.": "这座城市以美丽的花园闻名。",
    "The city planner decided to build an underground drainage system.": "城市规划师决定建一个地下排水系统。",
    "The city produced its own coinage from 1325 to 1864.": "该城在1325至1864年间自行铸造钱币。",
    "The city was shrouded in mist.": "城市笼罩在雾霭之中。",
    "The city's rush-hour traffic is intolerable.": "这座城市的高峰时段交通令人无法忍受。",
    "The classification based on DNA seems to be much more reliable.": "基于 DNA 的分类似乎更可靠。",
    "The clear blue sea beckoned.": "清澈蔚蓝的大海令人向往。",
    "The client was satisfied with our service.": "客户对我们的服务很满意。",
    "The cliff was almost vertical.": "那悬崖几乎是笔陡的。",
    "The climate here is warm and wet all year round.": "这里的气候终年温暖湿润。",
    "The climber inched up a vertical wall of rock.": "那名登山者一点点爬上了一处垂直的岩石峭壁。",
    "The climbers took cover from the storm in a cave.": "登山运动员在山洞里躲避暴风雨。",
    "The clouds glowed like burnished gold.": "云层发出金色的光芒。",
    "The club has live jazz on Sundays.": "该俱乐部每个星期天都有现场爵士乐演奏。",
    "The club was established in 1998.": "这个俱乐部成立于一九九八年。",
    "The cock crowed.": "公鸡啼叫。",
    "The Commerce Department repeatedly has imposed anti-subsidy duties on imports.": "商务部多次对进口产品征收反补贴税。",
    "The committee held its founding congress in the capital, Riga.": "委员会在首都里加举行了成立大会。",
    "The committee unanimously approved the plan.": "委员会一致通过了计划。",
    "The committee voted to re-elect him (as) chairman.": "委员会投票再次选举他担任主席。",
    "The common detailed design found among the pinnipeds probably indicates a common ancestor.": "在鳍足类动物中发现的共同的细节设计，这可能说明了它们有一个共同的祖先。",
    "The community depends on the shipping industry for its survival.": "这个地区靠航运业维持生活。",
    "The community mental health team saved my life.": "社区心理健康小组救了我的命。",
    "The community was like a big family.": "这个社区就像一个大家庭。",
    "The company employs 18 workers.": "该公司雇用18位职工。",
    "The company has won a contract to supply books and materials to schools.": "这家公司得到了一份向学校供应图书资料的合同。",
    "The company holds an annual meeting every December.": "公司每年十二月都举行年会。",
    "The company is girding its loins for a plunge into the overseas market.": "公司正准备打入海外市场。",
    "The company is now well positioned to compete in foreign markets.": "现在这家公司已准备好在国外市场竞争。",
    "The company is spending heavily to advertise its strongest brands.": "该公司在花重金为其最强势的品牌做广告。",
    "The company plans to expand its business overseas.": "公司计划向海外拓展业务。",
    "The company's annual revenues rose by 30%.": "公司的年收入增加了30%。",
    "The competition has been thrown wide open by the absence of the world champion.": "世界冠军的缺席使这场比赛变得胜负难定。",
    "The computer program searches, and bingo! We've got a match.": "电脑程序在搜索，瞧！找到匹配的了。",
    "The concert was sheer delight.": "这场音乐会是一次十足的享受。",
    "The concert will be broadcast live by the BBC.": "这场音乐会将由英国广播公司实况转播。",
    "The Conservatives plan to adopt this strategy by making utility companies print the average local electricity and gas usage on people's bills.": "保守党计划采用这一策略，让公用事业公司将当地的平均用电量和用气量印在人们的账单上。",
    "The constant noise made it hard to sleep.": "持续不断的噪声让人难以入睡。",
    "The corridor opened into a low smoky room.": "这条走廊通向一个既低矮又烟雾弥漫的房间。",
    "The cost of a loaf of bread has increased five-fold.": "一块面包的价格已经涨了5倍。",
    "The cost was negligible.": "费用不大，无关紧要。",
    "The costs have increased substantially.": "成本大大提高了。",
    "The costume designs are too fussy.": "这些服装设计过于花哨。",
    "The cottage sounds idyllic.": "小屋看来恬静宜人。",
    "The council has given the go-ahead to start building.": "委员会已批准破土动工。",
    "The countdown has begun for the launch of the space shuttle.": "航天飞机发射前的倒计时已经开始。",
    "The country has to import most of its raw materials.": "这个国家大多数原料均依赖进口。",
    "The country is enjoying a period of peace and prosperity.": "国家正值国泰民安、繁荣昌盛的时期。",
    "The country is totally self-sufficient in food production.": "在粮食生产上，这个国家完全做到了自给自足。",
    "The couple celebrated their golden wedding in January.": "这对夫妇在一月份庆祝了金婚。",
    "The couple plan to wed next summer.": "这俩人计划在夏天结婚。",
    "The course combines theory with practice.": "这门课将理论与实践结合起来。",
    "The court subpoenaed her to appear as a witness.": "法庭传唤她出庭作证。",
    "The court will make its ruling on the case next week.": "法庭下周将对本案件作出裁决。",
    "The crisis is entering a crucial, critical phase.": "危机正进入一个至关重要的决定性阶段。",
    "The criticism was wholly unjustified.": "这样的批评完全是不公平的。",
    "The crops are suffering from deficient rain.": "庄稼正遭受缺雨之苦。",
    "The crowd dispersed quickly.": "人群很快便散开了。",
    "The crown was set with precious jewels—diamonds, rubies and emeralds.": "王冠上镶嵌着稀世珍宝—有钻石、红宝石、绿宝石。",
    "The cultural relics are displayed in chronological sequence.": "这些文物是按年代顺序陈列的。",
    "The cupboard is easy to assemble.": "这个橱柜容易组装。",
    "The curriculum was too narrow and too rigid.": "课程设置过于狭窄和死板。",
    "The customer called to cancel.": "顾客打电话来取消了。",
    "The daffodils were in full bloom.": "水仙花盛开了。",
    "The dam had been breached.": "大坝决口了。",
    "The damages are designed to compensate victims for their direct losses.": "该赔偿金是用来补偿受害人的直接损失的。",
    "The deal will certainly raise the company's international profile.": "这宗交易肯定会提高这家公司的国际形象。",
    "The decline in marriage has been offset by a rise in cohabitation.": "同居人数的增加跟结婚人数的减少相抵消。",
    "The demand for clean energy is growing.": "人们对清洁能源的需求正在增长。",
    "The department has many prominent alumni.": "这个系出了许多杰出的校友。",
    "The description fits us to a tee.": "这个描述恰好符合我们的情况。",
    "The description was pretty vague.": "这项描述是相当含糊的。",
    "The development of an early-warning system has reversed that trend.": "安全预警系统的发展扭转了这一趋势。",
    "The diamond shines brightly in the sun.": "钻石在阳光下闪闪发光。",
    "The diet of the affluent has not changed much over the decades.": "富人的饮食数十年来没怎么变。",
    "The doctor doesn't know how to teach me geometry.": "这个教授不知道如何教我几何学。",
    "The doctor examined the patient carefully.": "医生仔细检查了病人的身体。",
    "The doctors have successfully concluded preliminary tests.": "医生们已成功完成了初步化验。",
    "The document impressed me with its elegant simplicity.": "这份文件以其精妙的简约给我留下了深刻的印象。",
    "The dog gave me a playful bite.": "狗闹着玩地咬了我一下。",
    "The dog had hurt its paw.": "狗弄伤了爪子。",
    "The dog was gnawing a bone.": "那狗在啃骨头。",
    "The dolphin is an intelligent animal.": "海豚是聪明的动物。",
    "The dome is 42.3 metres in diameter.": "这个穹顶直径为42.3米。",
    "The donkey brayed and tried to bolt.": "这头驴嘶叫着，企图挣脱缰绳。",
    "The donor prefers to remain anonymous.": "捐赠者希望不披露姓名。",
    "The dove is a universal symbol of peace.": "鸽子是和平的共同象征。",
    "The dove is symbolic of peace.": "鸽子是和平的象征。",
    "The drill has variable speed control.": "这钻机有变速控制。",
    "The driver gave me a wave and a toot.": "这个司机冲我挥手并鸣喇叭。",
    "The dropout rate among students is currently one in three.": "学生的辍学率目前是1/3。",
    "The duration of previous geologic periods was difficult to determine.": "以前很难确定地质期的持续时间。",
    "The Dutch battle against the sea is legendary.": "荷兰人与大海的战斗是传奇的。",
    "The eagle can soar without flapping their wings.": "老鹰无需振翼就能翱翔。",
    "The eagle was an emblem of strength and courage.": "鹰是力量和勇气的象征。",
    "The earth revolves on its axis.": "地球环绕自身的轴心转动。",
    "The earth takes a year to orbit the sun.": "地球绕太阳一周要一年的时间。",
    "The economy is at last beginning to recover.": "经济终于开始复苏了。",
    "The economy is in danger of collapse unless far-reaching reforms are implemented.": "除非实施影响深远的改革，否则经济就有崩溃的危险。",
    "The edge is as blunt as an old butter knife.": "刃钝得跟一把老黄油刀一样。",
    "The editor struck out the whole paragraph.": "编辑把整段全部删去了。",
    "The editors can give no guarantee that they will fulfil their obligations.": "这些编辑不能保证他们将履行职责。",
    "The egg tart is very delicious.": "这蛋塔真好吃啊。",
    "The eggs are about to hatch.": "这些蛋就要孵化了。",
    "The elderly are a formidable force in any election.": "老年人在任何选举中都是一股强大的力量。",
    "The election contest is heating up.": "选举竞争正趋于白热化。",
    "The elephant flapped its ears.": "大象拍打着双耳。",
    "The elevator rose with a shudder.": "电梯猛震一下，升上去了。",
    "The empire could not cohere as a legitimate whole.": "这个帝国无法凝聚成一个合法的整体。",
    "The Empire State Building is a familiar landmark on the New York skyline.": "帝国大厦是人们熟悉的纽约高楼大厦中的地标。",
    "The energy of a light photon or particle is different for each color.": "可见光子或粒子的能量因颜色不同而不同。",
    "The engine is now in perfect working order.": "发动机现在运转完全正常。",
    "The engine roared, and the vehicle leapt forward.": "引擎轰鸣，车子猛地向前驶去。",
    "The entire audience broke into loud applause.": "全场观众爆发出响亮的掌声。",
    "The equipment is of our own manufacture.": "这设备是我们自己制造的。",
    "The erupting gas might endanger local children.": "喷发的气体可能危及当地的儿童。",
    "The essence of education lies in the interaction between people.": "教育的本质在于人与人之间的互动。",
    "The euro remained firm against the dollar, but fell against the yen.": "欧元对美元依然坚挺，但对日元的汇率则下跌。",
    "The evening breeze ruffled the pond.": "那傍晚的微风吹皱了水塘的表面。",
    "The event was an undoubted success.": "这次活动是一个无可置疑的成功。",
    "The event was held in brilliant sunshine.": "这次活动在灿烂的阳光下举行。",
    "The events of that day were just a blur.": "那天发生的事只剩一片模糊的记忆。",
    "The exercises can be fun and a good warm-up for the latter part of the programme.": "这些练习很有趣，还可以为后面的课程做热身准备。",
    "The exhibit is moving on to Atlanta next month.": "本展览将于下月转移到亚特兰大。",
    "The exhibition is held annually.": "这个展览每年举行一次。",
    "The exhibition is organized chronologically.": "展览品是按其时间顺序来安排的。",
    "The exhibition is sure to be popular.": "这一展览肯定受欢迎。",
    "The exhibition tells the fascinating story of the steam age.": "展览讲述了蒸汽时代引人入胜的故事。",
    "The explosion caused little structural damage to the office towers themselves.": "这次爆炸对办公大楼本身几乎没有造成结构上的破坏。",
    "The expressway on-ramp lay just ahead.": "高速公路的入口匝道就在前方。",
    "The extra money came in very handy.": "这笔额外的钱正好派上了用场。",
    "The fable is on the next page.": "这篇寓言在下一页上。",
    "The fabric moulds to the body.": "这种织物很贴身。",
    "The face is the mirror of the soul.": "脸是反映灵魂的镜子。",
    "The facilities have been adapted to give access to wheelchair users.": "这些设施已经过改装，使轮椅使用者们能够进入。",
    "The factory employs more than 500 workers.": "这家工厂雇用了五百多名工人。",
    "The factory is working at full capacity.": "这家工厂在开足马力生产。",
    "The faculty agreed on a change in the requirements.": "全体教员同意改变要求。",
    "The family has grown in size recently.": "这家人最近添丁进口了。",
    "The family is a microcosm of society.": "家庭是社会的缩影。",
    "The family lives in harmony.": "这一家人相处得很融洽。",
    "The fast is broken at sunset, traditionally with dates and water.": "日落时开斋，按传统会吃海枣、喝水。",
    "The fax machine's packed up again.": "传真机又坏了。",
    "The fence snagged my sweater.": "栅栏把我的毛衣挂住了。",
    "The ferry is expected to dock at 6.": "渡船预计在6点停靠码头。",
    "The festival ended with a grand finale in Hyde Park.": "节日的压轴活动是在海德公园举行的盛大演出。",
    "The festival is an old tradition.": "这个节日是一项古老的传统。",
    "The figure in the picture looks like my teacher.": "画中的人看起来像我的老师。",
    "The figure is accurate to two decimal places.": "这个数精确到小数点后两位。",
    "The film earned him international fame.": "这部影片为他赢得了国际声誉。",
    "The final clause in the contract will be left untouched.": "合同的最后一项条款将不作改动。",
    "The final episode will be shown next Sunday.": "最后一集将于下周日播放。",
    "The financial markets have given the thumbs up to the new policy.": "金融市场已经接受了新政策。",
    "The fire caused extensive damage.": "火灾造成了巨大的损失。",
    "The firework spluttered and went out.": "花炮噼里啪啦地喷完后灭了。",
    "The firm has excellent customer relations.": "此公司与客户关系极好。",
    "The first day of August is Army Day.": "八月的第一天是建军节。",
    "The first part is to extract each packet.": "第一部分是提取每一个包。",
    "The first question is a cinch.": "第一个问题是小菜一碟。",
    "The fish took the bait.": "鱼咬了钓饵。",
    "The fish was cooked to perfection.": "这鱼烹得恰到好处。",
    "The flag waved in the breeze.": "旗子在微风中飘扬。",
    "The flame sputters out.": "火焰噼啪噼啪地熄灭了。",
    "The flood waters gradually subsided.": "洪水缓缓回落。",
    "The floor was overlaid with rugs of oriental design.": "地板上覆盖着东方图案的地毯。",
    "The flower opens to reveal a bee.": "花开了，露出来一只蜜蜂。",
    "The food smells absolutely marvellous.": "这食物闻起来香极了。",
    "The food was just wonderful!": "那吃的实在是好极了！",
    "The Foreign Minister held talks with his Chinese counterpart.": "外交部长与中国外交部长举行了会谈。",
    "The forest floor was carpeted with wild flowers.": "森林的地面上开满了野花。",
    "The formal procedures of scientific evaluation provided one framework.": "科学评估的正式程序提供了一个框架。",
    "The forum is now open to all budding entrepreneurs.": "该论坛现在向所有崭露头角的企业家开放。",
    "The fraction was then multiplied by 100 and rounded to the nearest half or whole number.": "该分数然后被乘以100，再四舍五入成半数或者整数。",
    "The fridge was completely bare.": "电冰箱里什么也没有。",
    "The frog puffed itself up.": "这只青蛙胀得鼓鼓的。",
    "The front of the building was covered with ivy.": "大楼的正面爬满了常春藤。",
    "The game didn't liven up till the second half.": "那场比赛直到下半场才精彩起来。",
    "The game had a single inviolable rule: obstacles were to be overcome, not circumvented.": "这个游戏有一个单一的不可违反的规则：困难是被克服的，不是被回避的。",
    "The game suddenly sparked to life.": "比赛突然变得激烈起来。",
    "The garden blazed with colour.": "花园里姹紫嫣红。",
    "The giant panda is regarded as the symbol of peace.": "大熊猫被视为和平的象征。",
    "The girls giggled at the joke.": "女孩子们让这笑话逗得咯咯笑。",
    "The golden light gilded the sea.": "金色的阳光使大海如金子般闪闪发光。",
    "The good overbalances the evil.": "善良压倒邪恶。",
    "The government declared the area a national park.": "政府宣布把该地区划为国家公园。",
    "The government has declared a state of emergency following the earthquake.": "地震发生后政府已宣布进入紧急状态。",
    "The government has set strict limits on public spending this year.": "今年，政府对公共开支规定了严格的限额。",
    "The government is determined to tackle inflation.": "政府决心解决通货膨胀问题。",
    "The government performed competently in the face of multiple challenges.": "政府在面临多重挑战时表现得很出色。",
    "The governor has enjoyed a huge surge in the polls in the wake of last week's convention.": "州长在上周大会之后的民意测验中支持率激增。",
    "The graph shows how house prices have risen since the 1980s.": "此图表明了自20世纪80年代以来房价上涨的情况。",
    "The grass had grown waist-high.": "草长得齐腰高了。",
    "The ground staff do all they can to prepare the field.": "场地保养人员全力准备赛场。",
    "The groundswell forced Arroyo to suspend the contracts in September.": "这一风波迫使阿罗约在9月份暂停了这些合同。",
    "The group had cobbled together a few decent songs.": "这个小组竟然拼凑出了几首像样的歌。",
    "The guard at the gate checked our tickets.": "门口的保安检查了我们的票。",
    "The guest list reads like a roll-call of the nation's heroes.": "客人名单念起来就像是在列数民族英雄。",
    "The guide contains details of no less than 115 hiking routes.": "这本导游指南包括多达115条徒步旅行路线的详细介绍。",
    "The guitarist on stage wears an enormous mask.": "台上这位吉他手戴着一个超大的面具。",
    "The ham had a smoky flavour.": "这火腿散发着一种烟熏的香味。",
    "The handkerchief is edged with lace.": "这条手绢镶着网眼花边。",
    "The handwriting belongs to a male.": "这笔迹出自一名男子之手。",
    "The happy couple and their respective parents took to the floor.": "那幸福的一对和他们各自的父母开始跳起舞来。",
    "The harbor is impossibly quaint and its views are breathtakingly beautiful.": "这个港口特别地古色古香，其风景令人叹为观止。",
    "The helicopter rose into the air.": "直升机升上了天空。",
    "The hen may not be able to feed its young.": "这只母鸡也许不能喂它的幼雏。",
    "The heroine is played by Demi Moore.": "女主角由黛米•摩尔扮演。",
    "The heroine looks like a fairy.": "女主角看上去像一个小精灵。",
    "The high cost of raw materials is keeping prices up.": "昂贵的原料费用使价格居高不下。",
    "The hills rise green and sheer above the broad river.": "群山青翠，陡然屹立于宽阔的大河之上。",
    "The hills sent back a faint echo.": "座座山丘传来微弱的回声。",
    "The horses laboured up the steep slope.": "那些马费力地爬上了陡坡。",
    "The horses' hooves raised a cloud of dust.": "马蹄翻飞，扬起一片尘土。",
    "The hot sun sapped our energy.": "火辣辣的太阳烤得我们虚软无力。",
    "The hotel combines comfort with convenience.": "这家旅馆既舒适又方便。",
    "The hotel flies the European Union flag.": "这家饭店悬挂着欧盟的旗帜。",
    "The hotel offers a high standard of comfort and service.": "这家旅馆提供高标准的舒适享受和优质服务。",
    "The hotel was incredible.": "这家旅馆棒极了。",
    "The house is built around a central courtyard.": "这房子是围绕着中央的庭院而建的。",
    "The house retains much of its original charm.": "这所房子保留了许多原有的魅力。",
    "The house was out of our price range and too big anyway. Besides, I'd grown fond of our little rented house.": "反正这个房子超出了我们的预算范围，而且也太大了。再说，我已经渐渐喜欢上我们租的小房子了。",
    "The huge boat cleaved the darkness.": "那艘巨轮在黑暗中破浪前行。",
    "The human skeleton consists of 206 bones.": "人的骨骼由206块骨头组成。",
    "The human spirit is virtually indestructible.": "人的精神实际上是不可摧毁的。",
    "The hurricane left a trail of destruction behind it.": "飓风过后满目疮痍。",
    "The ice is beginning to melt.": "冰开始融化了。",
    "The ice started to crack.": "冰开始裂了。",
    "The important thing is to keep trying.": "重要的是要不断尝试。",
    "The incidence of breast cancer increases with age.": "乳腺癌的发病率随着年龄的增长而上升。",
    "The inconsistency, though, is that I've never worked for a team more successful and cohesive than the one of which I am a member right now.": "然而，矛盾的是，我从未在一个比我现在所在的团队更成功、更有凝聚力的团队中工作过。",
    "The information he provided was of inestimable value.": "他提供的信息价值难以估量。",
    "The initial reaction has been excellent.": "最初的反应极好。",
    "The ink had faded to invisibility.": "墨水已退色看不见了。",
    "The inquiry is by no means cut and dried.": "调查之事远未盖棺定论。",
    "The insect's wings are almost transparent.": "这昆虫的翅膀几乎是透明的。",
    "The institute is dedicated to promoting Chinese culture and language.": "该学院致力于推广中国文化及语言。",
    "The instrument is beautifully made in brass.": "这个乐器是用黄铜精致铸造成的。",
    "The intent of this restriction was twofold.": "这种限制的意图是双重的。",
    "The internet has a great impact on our daily life.": "互联网对我们的日常生活影响很大。",
    "The Internet serves an amazing platform for the free exchange of ideas.": "网络可以作为一个可以自由交换思想的神奇平台。",
    "The irony is lost in translation.": "原文的反语用法在翻译中丢失了。",
    "The island is covered with seabirds.": "这岛上到处都是海鸟。",
    "The island is truly a heaven on earth.": "那个岛堪称人间天堂。",
    "The island's social hub is the Cafe Sport.": "该岛的社交中心是“运动咖啡馆”。",
    "The issue engendered controversy.": "这个问题引起了争论。",
    "The jeans stretch to provide a perfect fit.": "这条牛仔裤有弹性，可以完全贴身。",
    "The jet landed after a flight of just under three hours.": "这架喷气式飞机在仅仅不到三个小时的飞行后就抵达了。",
    "The job brings with it status and a high income.": "担任这一职务既有显贵的地位又有丰厚的收入。",
    "The job gave him his start in journalism.": "那份工作是他加入新闻界的开始。",
    "The job includes two weeks' paid vacation.": "这份工作包括两周的带薪假期。",
    "The job is yours for the asking.": "只要开口，这份工作就是你的了。",
    "The journey to the village took three hours.": "去村子的路程花了三个小时。",
    "The journey took approximately seven hours.": "旅程大约花了七个小时。",
    "The judge was praised for his courage and humanity.": "法官的勇气和人道受到称赞。",
    "The judges could not decide which category it belonged in.": "法官们无法决定它属于哪一类别。",
    "The juice contains no artificial preservatives.": "这种果汁不含人工防腐剂。",
    "The KAP involves three parties, namely client, server and KDC.": "KAP 涉及三方，即客户端、服务器和 KDC。",
    "The kettle began to whistle.": "烧水壶呜呜地响了起来。",
    "The key to his success is his logical mind.": "他成功的关键在于他的逻辑思维。",
    "The key to success as a romantic novelist is absolute belief in your story.": "一个浪漫派小说家成功的关键在于对自己故事的绝对信念。",
    "The key to success is preparation.": "成功的关键是准备。",
    "The kingdom of happiness is in your thought and feeling.": "幸福的王国就在你的思想和感受中。",
    "The ladder blew sideways.": "那梯子从一旁倒下了。",
    "The lake soon came into view.": "那湖很快映入眼帘。",
    "The lamb gave a faint bleat.": "羊羔轻轻地咩了一声。",
    "The lamp has a heavy base.": "这盏灯的底座很沉。",
    "The landlady patted her hair nervously.": "女房东不安地轻拍着她的头发。",
    "The landscape seemed to stretch into infinity.": "风景似乎延伸到了无穷远处。",
    "The largest organ in the body is the liver.": "体内最大的器官是肝脏。",
    "The latest iPhone 6s, for example, has a dual core processor and fits nicely into your pocket.": "例如，最新的 iPhone 6s 拥有双核处理器，可以很好地放进口袋。",
    "The lawyer argued that it is wrong to execute a person for a crime he committed while he was a minor.": "律师认为，因为一个人在未成年时所犯的罪而处死他是错误的。",
    "The leaves brushed her cheek.": "叶子轻拂她的面颊。",
    "The lecture was curtailed by the fire alarm going off.": "那次讲座被突然鸣响的火警中断了。",
    "The legislation will be difficult to enforce.": "这一法规将难以实施。",
    "The letter had clearly been written in haste.": "这封信明显是在匆忙中写的。",
    "The lid should fit snugly.": "盖子要盖紧。",
    "The life jacket failed to inflate.": "救生衣未能充气。",
    "The lighthouse beam was quite distinct in the gathering dusk.": "灯塔的光柱在渐暗的黄昏中相当清楚。",
    "The lighting at the disco was fantastic.": "迪斯科舞厅里灯光奇幻。",
    "The literal meaning of 'petrify' is 'turn to stone'.": "petrify的字面意思是turn to stone（变成石头）。",
    "The little rabbit has grown up.": "小兔子长大了。",
    "The little tailor went forth, and the hundred horsemen followed him.": "小裁缝出发了，一百名骑士跟在他后面。",
    "The local economy is poised for take-off.": "当地的经济蓄势待发。",
    "The locals are hospitable and welcoming.": "当地人热情好客。",
    "The long blades clashed together.": "长刀相击铿然作响。",
    "The long climb tested our fitness and stamina.": "那次长距离爬山是对我们健康状况和耐力的考验。",
    "The lowest estimate would put the worth of the jewel at ＄200.": "按最低的评估这块宝石也值 200 美元。",
    "The lunch was excellent, especially the first course.": "午饭非常好吃，尤其是第一道菜。",
    "The main bedroom is enormous.": "主卧室大极了。",
    "The main criterion is value for money.": "主要的标准是钱要用得划算。",
    "The main drain was blocked.": "主下水道被堵住了。",
    "The main feature of the phone is its long battery life.": "这款手机的主要特点是电池续航时间长。",
    "The main function of the heart is to pump blood.": "心脏的主要功能是泵血。",
    "The majority of people around here are decent people.": "这儿的大多数人都是正派人。",
    "The man doesn't look like a sportsman.": "这个人看起来不像运动员。",
    "The man was downright rude to us.": "这个家伙对我们无礼至极。",
    "The marathon is a severe test of stamina.": "马拉松赛跑是对耐力的严峻考验。",
    "The march degenerated into a riot.": "示威游行变成了暴动。",
    "The market was bustling with life.": "市场上生机勃勃。",
    "The meal was amazingly cheap.": "这餐饭便宜得出奇。",
    "The median time to a doctoral degree in the humanities is nine years.": "攻读人文学科博士学位的平均时间是9年。",
    "The meeting will begin at ten o'clock prompt.": "会议将于十点钟准时开始。",
    "The men ate a hearty breakfast.": "男士们吃了一顿丰盛的早餐。",
    "The menu changes weekly and usually includes a vegan option.": "这份菜单每周变化，而且通常包括纯素菜肴供选择。",
    "The menu included roast grouse.": "菜单里有烤松鸡肉。",
    "The menu varies with the season.": "菜单随季节而变动。",
    "The menu was on a blackboard.": "菜单在黑板上。",
    "The metal container began to emit a clicking sound.": "金属容器开始发出咔嗒咔嗒的声音。",
    "The microphone screeched with feedback.": "麦克风发出了尖厉的噪声。",
    "The might of the army could prove a decisive factor.": "军队的力量最终可能成为一个决定性的因素。",
    "The minister received some harsh criticism.": "部长受到了严厉的批评。",
    "The missile homed in on the target.": "导弹正向目标飞去。",
    "The mobile phone is a magic device widely used these days.": "手机是如今被广泛使用的神奇设备。",
    "The money is to help create jobs and boost the Iraqi economy.": "这笔钱将用于帮助创造就业机会和振兴伊拉克经济。",
    "The money will be used to repair faulty equipment.": "这笔钱将被用来修理出故障的设备。",
    "The monkey was swinging in the tree.": "猴子在树上荡来荡去。",
    "The monument was moved bodily to a new site.": "整个纪念碑被迁到了新的地点。",
    "The moon was rising in the inky sky.": "月亮升起在墨似的夜空中。",
    "The moon's pale light cast soft shadows.": "淡淡的月光投下柔和的暗影。",
    "The moral of that is—birds of a feather flock together.": "这个故事的寓意是——物以类聚，人以群分。",
    "The motive for the killing is unknown.": "杀人的动机不明。",
    "The motor industry is rejoicing at the cut in car tax.": "汽车工业对汽车减税感到非常高兴。",
    "The mountaineers found it hard to orient themselves in the fog.": "登山者在大雾中很难辨认方向。",
    "The movie broke all box-office records.": "这部影片打破了所有的票房纪录。",
    "The movie has a car chase to end all car chases.": "这部影片的汽车追逐场面非常刺激。",
    "The movie helped boost her screen career.": "那部电影有助于她的银幕生涯的发展。",
    "The municipal authorities gave the go-ahead for the march.": "市政当局批准了此次游行。",
    "The museum displays ancient Chinese art.": "博物馆展出了中国古代艺术品。",
    "The museum is certainly worth a visit.": "这家博物馆的确值得参观。",
    "The music builds up to a rousing climax.": "音乐逐渐达到了令人振奋的高潮。",
    "The music business marries art and commerce.": "音乐行当将艺术和商业结合在一起。",
    "The nation also exports beef.": "该国也出口牛肉。",
    "The nation hopes to get 50 percent of its energy from renewable sources by 2030.": "该国希望到2030年能有50%的能源来自可再生能源。",
    "The naturalness of the dialogue made the book so true to life.": "自然逼真的对话使得这本书非常贴近生活。",
    "The nearest public lavatory is at the station.": "最近的公共厕所在车站。",
    "The network will provide the gamut of computer services to your home.": "这个网络将为家庭提供全方位的计算机服务。",
    "The neural activity of the brain will become intensified.": "大脑的神经活动将会增强。",
    "The new airport will facilitate the development of tourism.": "新机场将促进旅游业的发展。",
    "The new ball gown was a great success.": "那件新款长礼服非常成功。",
    "The new bridge has been finished two years ahead of schedule.": "新桥提前两年落成。",
    "The new card will safeguard the company against fraud.": "新卡将保护公司免遭诈骗。",
    "The new cars will incorporate a number of major improvements.": "这种新型汽车将包含许多重大的改进。",
    "The new delivery service has taken off in a big way.": "新的递送服务迅速走红。",
    "The new exhibit will tour a dozen US cities next year.": "这批新展品明年将在美国十二个城市巡回展出。",
    "The new hospital opens on July 1st.": "这家新医院七月一日开诊。",
    "The new job doesn't pay as much but we won't starve!": "新工作的工资没有过去多，不过我们不至于挨饿！",
    "The new librarian is a friend of mine.": "这位新来的图书管理员是我的朋友。",
    "The new library is close to completion.": "新图书馆快要竣工了。",
    "The new magazine has really taken off.": "这份新杂志真是大受欢迎。",
    "The new marine reserve, now the largest in the Pacific, will permit no fishing or mining.": "新的海洋保护区是目前太平洋中最大的保护区，这里不允许进行捕鱼或采矿。",
    "The new method is more efficient.": "新方法效率更高。",
    "The new policy appeals to young people.": "新政策对年轻人很有吸引力。",
    "The new sports stadium is the pride of the town.": "新体育场是这个城市的骄傲。",
    "The new tax is fairer than the old system.": "新税制比旧税制公正。",
    "The new tool enables us to work faster.": "新工具让我们工作得更快。",
    "The new treaty establishes a free trade zone.": "新条约设立了自由贸易区。",
    "The new-media industry attracts young and creative people.": "新媒体产业吸引了年轻、有创造力的人们。",
    "The news filled her with delight.": "这个消息让她满心欢喜。",
    "The news gave a fillip to the telecommunications sector.": "这个消息给电信部门注了一剂强心针。",
    "The news heartened everybody.": "这个消息鼓舞了每个人。",
    "The news lifted our spirits.": "这消息使我们群情振奋。",
    "The newspapers have biased people against her.": "报章使人们对她产生了偏见。",
    "The ninth boy is from England.": "第九个男孩来自英国。",
    "The noise came at us from all sides.": "噪音从四面八方向我们袭来。",
    "The northwest became the country's breadbasket.": "西北地区成为了该国的粮仓。",
    "The novel was reissued in paperback.": "这本小说重新发行了平装本。",
    "The number of smokers has decreased in recent years.": "近年来，吸烟人数有所减少。",
    "The nurse cleaned the wound.": "护士清洗了伤口。",
    "The object is to educate people about road safety.": "目的就是教育人们注意交通安全。",
    "The observational work is carried out on a range of telescopes.": "观测工作是借助于各种望远镜来进行的。",
    "The officer gave the command to start the march.": "军官下令开始行军。",
    "The old house is still in good condition.": "这座老房子仍然保存得很好。",
    "The old mill is now little more than a ruin.": "老磨坊现在只剩下一点残垣断壁了。",
    "The only consolation for the baseball team is that they look likely to get another chance.": "对这支棒球队的惟一安慰是他们看来可能会得到另一次机会。",
    "The only requirement was bravery.": "唯一需要的是勇气。",
    "The only sound was the soft tick of the clock.": "唯一的响声是钟表轻轻的滴答声。",
    "The only way to break the pressures on both mental health services and schools is to reinvest in early intervention services inside schools.": "消除心理健康服务机构及学校压力的唯一方法是，重新投资学校内部所提供的早期干预服务。",
    "The opera is vintage Rossini.": "这部歌剧是罗西尼的最佳代表作。",
    "The operation saved her life.": "手术挽救了她的生命。",
    "The optimum moment has been whittled down to 7:22 a.m.": "最佳时刻已缩减至上午7点22分。",
    "The orchestra played superbly.": "这支管弦乐队演奏得好极了。",
    "The ore came mainly from their company.": "这些矿石主要来自他们公司。",
    "The organization distributed food to the earthquake victims.": "这个机构向地震灾民分发了食品。",
    "The outside air was heavy and moist and sultry.": "户外的空气阴沉、潮湿而闷热。",
    "The oven takes a while to heat up.": "烤箱得过会儿才能热起来。",
    "The overall effect of the painting is overwhelming.": "这幅画的总体效果气势磅礡。",
    "The overall goal of her work has been to depict the world of the soul and the spirit, not to mirror concrete reality.": "她作品的总体目标是描绘灵魂和精神的世界，而不是反映具体的现实。",
    "The overall picture for farming is encouraging.": "农业的总体形势是令人鼓舞的。",
    "The ozone layer screens out dangerous rays from the sun.": "臭氧层能遮挡住来自太阳的有害射线。",
    "The pain stabbed at his chest.": "他胸部疼得像刀扎似的。",
    "The pain was indescribable.": "疼痛得无法形容。",
    "The paint has a satin finish.": "漆面像缎子一样光滑。",
    "The painting will be put on public display next week.": "这幅画将于下周公开展出。",
    "The palace is now open to the public.": "这座宫殿现在向大众开放了。",
    "The panda is a shy creature.": "熊猫是一种胆小的动物。",
    "The panda's natural habitat is the bamboo forest.": "大熊猫的天然栖息地是竹林。",
    "The parcel came in this morning's post.": "这个包裹是今天上午邮送来的。",
    "The partnership was recently made official through a memorandum of understanding.": "这一伙伴关系最近通过一份谅解备忘录正式确立。",
    "The parts of an automobile are standardized.": "汽车零件是标准化了的。",
    "The party was so good I couldn't drag myself away.": "这聚会太开心了，我舍不得离开。",
    "The party was stupefyingly dull.": "这次聚会无聊透了。",
    "The passion principle's popularity is even stronger among those facing job instability.": "在那些面临就业不稳定的人群中，热情原则理念甚至更为盛行。",
    "The path wound down to the beach.": "这条小路弯弯曲曲通向海滩。",
    "The patient made a rapid recovery.": "病人很快恢复了健康。",
    "The pen is a magic tool.": "笔是一种神奇的工具。",
    "The people seem genuinely glad to see you.": "人们看到你似乎真得很高兴。",
    "The people yearned for peace.": "人民渴望和平。",
    "The photo captures the beauty of the sunset.": "这张照片捕捉到了日落的美景。",
    "The photograph showed him to advantage.": "他在这张照片中照得挺不错的。",
    "The physical stamina required for this sport is intense but the psychological demands are even more overwhelming.": "这项运动需要很强的身体耐力，但对心理上的要求更是压倒性的。",
    "The physician may prescribe but not administer the drug.": "内科医师可以开处方但不可发药。",
    "The pig rose squealing and bolted.": "那头猪尖叫着站起来，飞快地跑开了。",
    "The pillar obstructed our view of the stage.": "柱子挡着，我们看不见舞台。",
    "The pilot escaped death by seconds.": "这位飞行员数秒之内死里逃生。",
    "The place is balm to the soul.": "这个地方是对心灵的抚慰。",
    "The plan is entirely without merit.": "这个计划毫无价值。",
    "The plan received widespread support throughout the country.": "这项计划得到了全国的普遍支持。",
    "The plan was based on sound commercial logic.": "这个计划建立在合理的商业逻辑之上。",
    "The plane is ready for take-off.": "飞机准备随时起飞。",
    "The plane made a smooth landing.": "飞机平稳降落。",
    "The plane was piloted by the instructor.": "飞机由教练员驾驶。",
    "The plans have already come in for fierce criticism.": "这些计划已遭到激烈的批评。",
    "The plant's stem is marked with thin green longitudinal stripes.": "这种植物的茎上长有绿色细长条纹。",
    "The plants grow best in cool, damp conditions.": "这种植物最适合在阴凉、潮湿的环境下生长。",
    "The play has a very strong cast.": "这部剧演员阵容强大。",
    "The players deserve a pat on the back.": "运动员们值得表扬。",
    "The poem conveys his deep reverence for nature.": "这首诗表达了他对大自然的深深崇敬之情。",
    "The poem is too long to quote in its entirety.": "这首诗太长，不能全部引用。",
    "The point you make is perfectly valid.": "你提出的论点完全站得住脚。",
    "The police also found a pistol.": "警方还发现了一把手枪。",
    "The police are trying to recruit more black and Hispanic officers.": "警方正试图招收更多的黑人和西班牙裔的警官。",
    "The police are trying to recruit more officers from ethnic minorities.": "警察机关正试图从少数民族中征募更多的新警员。",
    "The police arrived to arrest him.": "警察赶来逮捕了他。",
    "The police carried out a thorough investigation.": "警方展开了全面的调查。",
    "The police caught him speeding.": "警察发现他超速行驶。",
    "The police force is committed to being an equal opportunity employer.": "警察机构致力于成为提供均等机会的雇主。",
    "The police play a vital role in our society.": "警察在我们的社会中起着极其重要的作用。",
    "The police vigorously denied that excessive force had been used.": "警方坚决否认曾过度使用武力。",
    "The policy is to integrate children with special needs into ordinary schools.": "这项政策旨在使有特殊需要的儿童融入普通学校。",
    "The polished floor glowed richly.": "光洁无瑕的地板十分明亮。",
    "The pond was well stocked with fish.": "池塘里养了许多鱼。",
    "The pony swished its tail.": "小马刷刷地甩着尾巴。",
    "The poor boy became a famous engineer when he grew up.": "这个贫穷的男孩长大后成为了一名著名的工程师。",
    "The port had been attacked by German dive bombers for the past five days.": "德军的俯冲轰炸机已经连续五天空袭这个港口了。",
    "The port is quiet and unspoiled.": "这个港口很安静，有未受破坏的自然美。",
    "The porter expects a gratuity.": "那个搬运工想要小费。",
    "The position of chairman has been vacant for some time.": "主席的职位已经空缺一段时间了。",
    "The possibilities are endless.": "存在着无限的可能性。",
    "The potassium content of foodstuffs is very variable.": "食品中钾的含量是多变的。",
    "The pound rallied against the dollar.": "英镑对美元的比值回升了。",
    "The power of the Green movement in Germany has made that country a leader in the drive to recycle more waste materials.": "德国环保运动的力量已经使该国成了循环利用更多废料运动中的领先者。",
    "The president made a stirring speech.": "总统作了一次激动人心的演讲。",
    "The press could scent a scandal.": "记者觉察出有桩丑闻。",
    "The pressure for change continued to mount.": "改革的呼声持续高涨。",
    "The priest intoned the final prayer.": "神父庄重地念了最后的祷文。",
    "The prime aim is to keep inflation down.": "首要目标是抑制通货膨胀。",
    "The principal knows all the students by name.": "校长能叫出所有学生的姓名。",
    "The prison is infested with rats.": "那座监狱里鼠满为患。",
    "The prisoner was released after ten years.": "那名囚犯十年后获释。",
    "The private lives of movie stars never fail to fascinate.": "电影明星的私生活总为人所津津乐道。",
    "The problem is more complex than it looks.": "这个问题比看起来更复杂。",
    "The problem lies in deciding when to intervene.": "问题在于决定何时介入。",
    "The process is repeated after a short interval of time.": "该程序间隔很短时间就重复一次。",
    "The product has been a phenomenal success.": "这一产品获得了极大的成功。",
    "The product provided inadequate vitamin and mineral supplementation.": "这种产品不能充分补充维生素和矿物质。",
    "The progress of science is unstoppable.": "科学的进步是无法阻挡的。",
    "The project is nearing completion.": "这项工程就要竣工了。",
    "The prospect of a month without work was beckoning her.": "一个月的闲暇时光令她神往。",
    "The pull mechanism has long been favored by most scientists.": "长期以来，拉力机制一直受到大多数科学家的青睐。",
    "The pump sucks air out through the valve.": "气泵通过阀门把空气抽出去。",
    "The punch sent him flying.": "那一拳把他打倒了。",
    "The quality objectives shall be measurable and consistent with the quality policy.": "品质目标应是可测量的，并与品质方针保持一致。",
    "The Queen laid a wreath at the war memorial.": "女王向阵亡将士纪念碑献了花圈。",
    "The queue gradually shuffled forward.": "排队等候的人逐渐向前挪着脚步。",
    "The quota of four tickets per person had been reduced to two.": "每人4张票的限额已减少到了2张。",
    "The railway line was electrified in the 1950s.": "这条铁路线在20世纪50年代就实现了电气化。",
    "The rain lashed at the window.": "雨点猛烈地打在窗户上。",
    "The recording sounds very crisp, considering its age.": "考虑到这录音已年代久远，听起来声音还是挺清楚的。",
    "The red triangle denotes danger.": "红色三角形表示危险。",
    "The referee blew his whistle.": "裁判吹响了哨子。",
    "The rent is inclusive of water and heating.": "租金包括水费和暖气费。",
    "The repetitive motion can provide an outlet for nervous energy.": "这种重复运动可以释放一些紧张的能量。",
    "The report is underpinned by extensive research.": "这份报告以广泛的研究为基础。",
    "The report paints a vivid picture of life in the city.": "报告生动地描绘了都市生活。",
    "The report repays careful reading.": "这份报告值得仔细阅读。",
    "The research investigates how foreign speakers gain fluency.": "这项研究旨在调查讲外语的人如何增加流利程度。",
    "The resort is a playground of the rich and famous.": "这个度假胜地是富翁名流的娱乐场所。",
    "The restaurant has a large patronage.": "光顾这家餐馆的人很多。",
    "The restaurant is open every day except Monday.": "这家餐馆除了星期一每天都营业。",
    "The restaurant trade is on the upturn.": "餐厅业正在复苏。",
    "The result has been a giant leap in productivity.": "其结果就是生产力的大幅度提高。",
    "The results are expressed in descending numerical order.": "结果按数字降序列出。",
    "The results may enlighten you.": "这个结果可能会对你有启发。",
    "The results were pretty good.": "结果相当不错。",
    "The retail division is BT's cash cow.": "零售部是英国电信公司的摇钱树。",
    "The review is a brilliant piece of writing.": "这篇评论很精彩。",
    'The right sort come of themselves; they tap at my forehead and say, "Here we are."': "真正的故事都是自己来的。它们轻敲着我的前额，说：“我来了！”",
    "The rise of obesity is a major public health concern around the world.": "肥胖症的增加是世界范围内一个主要的公共健康问题。",
    "The rising number of car crimes is a nationwide problem.": "汽车犯罪不断增加是个全国性的问题。",
    "The river banks are a haven for wildlife.": "河的两岸是野生动物的自然栖息地。",
    "The river snakes through some of the most beautiful countryside in Hunan province.": "这条河蜿蜒流过湖南省一些最美丽的乡村。",
    "The road snaked away into the distance.": "公路蜿蜒伸向远方。",
    "The road wanders along through the hills.": "这条路蜿蜒曲折地穿过山丘。",
    "The road was a ribbon of moonlight.": "这条路在月光下如同一条缎带。",
    "The robbers were wearing stocking masks.": "强盗戴着长筒袜面罩。",
    "The rocket soared skywards.": "火箭呼啸着朝天上飞去。",
    "The Roman senate declares war on Tarentum.": "罗马元老院向塔伦特姆宣战。",
    "The rooms on this storey connect.": "这层楼的房间是相通的。",
    "The roses are in flower early this year.": "今年玫瑰花开得早。",
    "The route is well signposted.": "这条路线路标设置完善。",
    "The rug adds a dash of colour to the room.": "小地毯为房间增添了一点色彩。",
    "The ruling should be applied retroactively.": "这一裁决应该具有追溯效力。",
    "The runway is simply a strip of grass.": "所谓跑道不过是一长条草地而已。",
    "The sack is too heavy to lift—you'll have to drag it.": "这麻袋太重了，提不起来。你得拖着走。",
    "The sale drew large crowds.": "减价销售吸引了大批顾客。",
    "The satellite will be used mainly to relay television programmes.": "这颗卫星将主要用来转播电视节目。",
    "The scarab represents self-generation, resurrection and renewal.": "圣甲虫代表着自生、复活和更新。",
    "The scent of climbing roses wafts through the window.": "蔷薇的香味随风从窗户飘进来。",
    "The scheme has been set up to help homeless people.": "这个计划的目的是帮助无家可归的人。",
    "The school granted him a scholarship.": "学校授予他一笔奖学金。",
    "The school has a reputation for high standards of discipline.": "这所学校因纪律严格而名闻遐迩。",
    "The school has a very high teacher-student ratio.": "这所学校的师生比例很高。",
    "The school has recently built a new gym.": "学校最近新建了一个体育馆。",
    "The school is within walking distance of my home.": "从我家走路就能到学校。",
    "The school was not big enough to accommodate all the children.": "学校没有足够的地方容纳所有的学生。",
    "The school will announce the results next week.": "学校将在下周公布结果。",
    "The screw had worked loose.": "这螺丝钉松动了。",
    "The script was workmanlike at best.": "这部剧本充其量不过是匠人之作。",
    "The seagulls soared then dived.": "海鸥翱翔着，然后俯冲下来。",
    "The second is government policy and subsidy.": "二是政府政策和补贴。",
    "The secret of success is honesty and fair dealing.": "成功的秘诀是诚实和公平交易。",
    "The section on dialects, that's the kind of thing that's always sort of intrigued me, you know?": "关于方言的部分总是让我很感兴趣，您知道吗？",
    "The seeds will sprout in a few days.": "这些种子几天后就会发芽。",
    "The seminars are free, with lunch provided.": "研讨会是免费的，还提供午餐。",
    "The senator gave his standard stump speech.": "那位参议员进行了一次例行的竞选巡回演说。",
    "The service at the hotel is efficient and unobtrusive.": "那旅馆的服务工作有效率而不夸张。",
    "The shelter was filled with joy.": "收容所里充满了欢乐。",
    "The ship has a tonnage of twenty thousand.": "这艘船的吨位是2万吨。",
    "The ship sliced the water.": "船破浪前进。",
    "The ship's interior was an utter shambles.": "那艘船的内部一片狼藉。",
    "The shop sells only fresh local produce.": "这家商店专售当地的新鲜农产品。",
    "The shop's opening coincided with the Christmas rush.": "这家商店的开张正赶上圣诞节购物高峰。",
    "The shot was well beyond the reach of the goalkeeper.": "这次射门使守门员鞭长莫及。",
    "The show barely covered its costs.": "这场演出勉强够本。",
    "The show was just awesome.": "演出实在棒极了。",
    "The siege is now in its eighteenth day.": "围困现在是第18天了。",
    "The sign on the wall said 'Now wash your hands'.": "墙上的牌子上写着“请洗手”。",
    "The signal system on the railroad served as the basis for the first traffic light.": "铁路上的信号系统成为第一个交通信号灯的基础。",
    "The signature was still legible.": "签名仍清晰可辨。",
    "The significance of saving land for endangered species can't be overemphasized.": "为濒临绝种的物种保留栖息地的重要性无论如何强调都不为过。",
    "The Silk Road allowed the sharing of valuable goods and new ideas.": "丝绸之路让有价值的商品和新思想得以分享。",
    "The silver cup was engraved with his name.": "银杯上刻有他的名字。",
    "The similar spellings often confuse learners.": "相似的拼写常让学习者感到困惑。",
    "The site gives neophytes the chance to learn from experts.": "这个网站给新手提供了向专家学习的机会。",
    "The situation has changed somewhat since we last met.": "自我们上次见面以来情况有些变化。",
    "The situation was described by one insider as 'absolute chaos'.": "据一名内部人士说，实情是乱作一团。",
    "The ski had become disconnected from the boot.": "滑雪板与靴子脱离了。",
    "The skin on her cheeks and around her eyes was beginning to wrinkle.": "她脸颊上和眼睛周围的皮肤开始起皱纹了。",
    "The skirt has a side opening.": "这裙子是侧面开口的。",
    "The sky cleared after the storm.": "暴风雨过后，天转晴了。",
    "The sky was a brilliant blue.": "天空一片蔚蓝。",
    "The sky was peach coloured in the east, deep blue and starry in the west.": "东方的天空色泽桃红，西方的天空深蓝并星光灿烂。",
    "The skyscraper towers into the clouds.": "那幢摩天大楼高耸入云。",
    "The smoke curled steadily upwards.": "烟袅袅上升。",
    "The snake slowly uncoiled.": "蛇慢慢地展开了盘着的身体。",
    "The snow was like powder.": "雪像粉末一样。",
    "The so-called bargain was just a big con!": "这种所谓的减价商品只不过是个大骗局！",
    "The soldier sprang to attention.": "那个士兵迅速做立正姿势。",
    "The space shuttle Atlantis returned safely to Earth today.": "亚特兰蒂斯号航天飞机今天安全返回地球。",
    "The space shuttle returned safely today from a 10-day mission.": "航天飞机在为期10天的任务之后于今日平安返回。",
    "The space underneath could be used as a storage area.": "下面的空间可被用作一个储藏区。",
    "The speaker was now warming to her theme.": "演讲者就她的主题越讲越起劲。",
    "The speed limit on the freeway is 55mph.": "这条高速公路的限速为每小时55英里。",
    "The sports center is superb.": "这个体育中心是一流的。",
    "The sports event attracted thousands of people.": "这场体育赛事吸引了数千人。",
    "The staff were very good.": "员工们都很棒。",
    "The stars sparkle in the dark sky.": "夜晚的天空上星星闪闪发光。",
    "The state has a duty to protect its citizens against external enemies.": "国家有义务保护本国公民不受外敌侵犯。",
    "The stereotype of German humourlessness is believed to derive from their reputation for efficiency, punctuality and rationality, presumed to be at the expense of humor.": "对于德国人缺乏幽默感的成见来自他们在效率、守时和理性上的名声，这些被认为是以失去幽默感为代价的。",
    "The stewed apple was sour even with honey.": "炖过的苹果即使加了蜂蜜也还是酸的。",
    "The store has a prime position in the mall.": "这家商店位于商业中心一个非常理想的位置。",
    "The store sells big ones, small ones, medium ones, or what have you.": "那家商店卖大号的、小号的、中号的，应有尽有。",
    "The storm caused serious damage to the crops.": "暴风雨给庄稼造成了严重损害。",
    "The story contains many levels of paradox.": "这个故事包含很多层面的悖论。",
    "The story has a happy ending.": "故事的结局很圆满。",
    "The story is a magical mix of fantasy and reality.": "这个故事是一个幻想与现实的奇妙组合。",
    "The story opens with a murder.": "这个故事以谋杀案开始。",
    "The story shows a strong narrative gift and a vivid eye for detail.": "这个故事显示出很强的叙事才能和对细节的生动观察力。",
    "The strategy worked brilliantly.": "这项策略非常成功。",
    "The streets were littered with rubbish.": "街上到处都是垃圾。",
    "The students gathered in the hall for the lecture.": "学生们聚集在礼堂里听讲座。",
    "The students return in October for the start of the new academic year.": "学生们十月返校，开始新学年。",
    "The study concluded that exercise improves sleep.": "这项研究得出结论，运动能改善睡眠。",
    "The subjects of the curriculum form a coherent whole.": "课程中的科目构成了一个连贯的整体。",
    "The sudden interruption stopped Justin in mid-sentence.": "贾斯廷话说到一半时被突然打断了。",
    "The sun broke through at last in the afternoon.": "下午太阳终于拨云而出。",
    "The sun dipped below the horizon.": "太阳落到地平线下了。",
    "The sun had melted the snow.": "阳光融化了积雪。",
    "The sun is already high in the sky.": "太阳早已高挂在天上了。",
    "The sun rises in the east.": "太阳从东方升起。",
    "The sun was low in the sky.": "太阳低挂在天空。",
    "The sun went behind a cloud.": "太阳躲在了一朵云的后面。",
    "The Supreme Court unanimously ruled that racial segregation in schools was unconstitutional.": "最高法院一致裁定学校实施的种族隔离措施违反宪法。",
    "The surface of the moon is pitted with craters.": "月亮的表面布满陨石坑。",
    "The surgeon would pick up his instruments, probe, repair, and stitch up again.": "外科医生会拿起器械进行探查、修复，然后再缝合。",
    "The swimmer emerged from the lake.": "游泳者从湖水中浮出来。",
    "The system is open to abuse.": "这项制度容易被滥用。",
    "The tactic never really works.": "这种策略从未真正奏效。",
    "The tailor delicately plied his needle.": "裁缝精巧地飞针走线。",
    "The Taj Mahal is a magnificent building.": "泰姬陵是一座宏伟的建筑。",
    "The talks can succeed if both sides are flexible and serious.": "如果双方都灵活并且认真，这些会谈就能成功。",
    "The tank became bogged down in mud.": "坦克陷入了烂泥中。",
    "The tanker began to spill its cargo of oil.": "油轮已开始漏油。",
    "The task requires extraordinary patience and endurance.": "这项工作需要非凡的耐心和毅力。",
    "The tax cuts will give a much needed boost to the economy.": "减税将给经济带来迫切需要的推动力。",
    "The teacher asked us to conduct an experiment.": "老师让我们做一个实验。",
    "The teacher decided to adopt a different approach and teach the poems through story-telling.": "这位老师决定采用一种不同的方法，即通过讲故事来教诗歌。",
    "The team consists of five students.": "这个小组由五名学生组成。",
    "The team hung on for victory.": "这个队为了胜利坚持不懈。",
    "The team's logo was emblazoned on the baseball caps.": "球队标识醒目地印在棒球帽上。",
    "The team's success was largely due to her efforts.": "这个队的成功在很大程度上是她努力的结果。",
    "The temperature has dropped considerably.": "温度已大大降低。",
    "The temple is one of the glories of ancient Greece.": "这座庙宇是古希腊的一大骄傲。",
    "The tent packs away in a small bag.": "帐篷可以折叠装进小袋子里。",
    "The test was to assess aptitude rather than academic achievement.": "该测试将评估能力而不是学业成绩。",
    "The theory does not apply universally.": "这个理论并非放之四海而皆准。",
    "The thief got clean away.": "那小偷已逃之夭夭。",
    "The three of them narrate the same events from three perspectives.": "他们3个人从3个角度叙述同样那些事件。",
    "The thunder growled menacingly.": "雷声轰鸣，叫人害怕。",
    "The ticket will guarantee you free entry.": "这张票可保证你免费入场。",
    "The tiger prowled through the undergrowth.": "老虎悄然穿过矮树丛。",
    "The tiger's home is in the jungle.": "老虎栖息在丛林里。",
    "The time to act is now.": "现在就是采取行动的时候了。",
    "The top door opened outward.": "最上面的门向外开着。",
    "The top seed won comfortably.": "头号种子选手轻松获胜。",
    "The total has rocketed from 376 to 532.": "总数从376猛增到532。",
    "The town is built on a slope.": "这座城建在斜坡上。",
    "The town itself was full of life and character.": "这座城镇本身就充满了活力和个性。",
    "The tractor hauled the fertilizer away.": "拖拉机把肥料拉走了。",
    "The trade association promotes ethical business practices.": "这个贸易协会提倡合乎道德标准的商业行为。",
    "The trade balance has been in deficit for the past five years.": "过去五年来贸易状况一直是逆差。",
    "The traditional wedding is a long and colorful affair.": "传统的婚礼是一件持续时间长而华美的喜事。",
    "The train arrives at midday.": "列车正午到达。",
    "The train chugs down the track.": "火车沿着轨道嘎嚓嘎嚓地缓慢行驶着。",
    "The train drew into the station.": "火车徐徐驶入车站。",
    "The trains don't even have proper air-conditioning.": "地铁上甚至都没有合适的空调系统。",
    "The transaction is completed by payment of the fee.": "交易在支付费用之后就完成了。",
    "The tree trunk was hollow inside.": "这树干里面是空的。",
    "The trees are coming into leaf.": "树开始长叶子了。",
    "The trees are in blossom.": "树上鲜花盛开。",
    "The trial was stopped and the results declared invalid.": "审判被终止了，其结果被宣布无效。",
    "The trip gave me a new experience of village life.": "这次旅行让我对乡村生活有了新的体验。",
    "The trip will combine business with pleasure.": "此次旅行将把出差和娱乐结合起来。",
    "The truck fishtailed when Bruun hit the brake.": "当布隆踩刹车时，卡车摆尾行驶。",
    "The truck skidded sideways across the road.": "卡车横着滑到公路另一侧。",
    "The true cultural heart and soul of Alaska's fisheries, however, is salmon.": "然而，阿拉斯加渔业真正的文化核心和灵魂是鲑鱼。",
    "The tumour had shrunk to the size of a pea.": "肿瘤已缩小到豌豆大小。",
    "The twins look exactly the same.": "这对双胞胎看起来一模一样。",
    "The two answers differ in the last step.": "这两个答案在最后一步有所不同。",
    "The two candidates stood head and shoulders above the rest.": "这两名候选人远远胜过其他人。",
    "The two companies agreed to cooperate on the project.": "两家公司同意在这个项目上合作。",
    "The two deaf actors converse solely in signing.": "两位聋哑演员只靠打手势语交谈。",
    "The two of them made a handsome couple.": "这对夫妻男俊女靓。",
    "The two sides argue about the cost.": "双方就费用问题争论不休。",
    "The two sisters looked forward to their yearly meetings.": "姐妹俩期盼着她们一年一度的会面。",
    "The two teams were well matched.": "这两个队势均力敌。",
    "The U.S. and Jamaica still use the Fahrenheit scale.": "美国和牙买加仍然使用华氏温标。",
    "The United Nations has pleaded for a halt to the bombing.": "联合国已呼吁停止轰炸。",
    "The universe is slowly yielding up its secrets.": "宇宙慢慢地展现出它的秘密。",
    "The university is highly rated for its research.": "这所大学因其研究工作而受到高度评价。",
    "The University of Washington elected him dean in 1956.": "华盛顿大学在1956年选他为院长。",
    "The use of these materials does involve some inherent questions.": "对这些材料的使用确实涉及了一些固有的问题。",
    "The vacuum has an unpleasant smell.": "这个真空吸尘器有股难闻的气味。",
    "The valley spread out beneath us.": "山谷在我们下方延伸。",
    "The value of regular exercise should not be underestimated.": "经常锻炼的好处不应低估。",
    "The vast majority live further inland.": "大多数人居住在更远的内陆。",
    "The vastness of space really boggles the mind.": "太空之辽阔的确使人难以想象。",
    "The verb 'rely' takes the preposition 'on'.": "动词rely需要和介词on连用。",
    "The verb should be in the plural.": "这个动词应该用复数形式。",
    "The verb should be in the singular.": "这个动词应当用单数形式。",
    "The veteran soldier has fought many memorable battles.": "这个老兵参加过许多难忘的战斗。",
    "The view was obscured by fog.": "雾中景色朦胧。",
    "The villa sleeps 10.": "这幢别墅可供10人住宿。",
    "The village lies five miles due north of York.": "这个村庄位于约克正北五英里处。",
    "The wagon broke free from the train.": "这节货车车厢脱离了列车。",
    "The walk gave me a good appetite.": "散步使我胃口大开。",
    "The walls have been painted bright yellow.": "这些墙壁已被漆成亮黄色。",
    "The Wanglang Preserve in western Sichuan is the haunt of the giant panda.": "川西的王朗自然保护区是大熊猫出没的地方。",
    "The warning was radioed to headquarters.": "通过无线电向总部发出了警报。",
    "The watch was a gift from my mother.": "这块表是母亲给我的礼物。",
    "The water buffalo squelched up and down the paddy fields, pulling the plough.": "水牛拉着犁，在稻田里咕唧咕唧地走着。",
    "The waves swirled and eddied around the rocks.": "波浪翻滚着在岩石周围打旋。",
    "The wax began to run.": "蜡开始熔化了。",
    "The weapon used in the raid was a replica.": "抢劫案中使用的武器是一件仿制品。",
    "The weather was marvellous.": "天气棒极了。",
    "The web is for everybody!": "这个网站是属于每一个人的！",
    "The wedding was a very grand occasion.": "婚礼场面非常隆重。",
    "The whale is a mammal.": "鲸鱼是哺乳动物。",
    "The white flowers are pleasantly scented.": "那些白色的花芳香怡人。",
    "The white-haired farmer laughed toothlessly.": "白发农民露出缺齿的微笑。",
    "The whole affair ended in tragedy.": "整个事件以悲剧而告终。",
    "The whole argument rests on a false assumption.": "整个论证都是基于一个错误的假设。",
    "The whole room burst into applause.": "屋里的人发出一片掌声。",
    "The wind was so strong that it forced us to stay inside.": "风太大了，我们只好待在室内。",
    "The winding trail caused us to lose our orientation.": "迂回曲折的小道使我们迷失了方向。",
    "The winner gets first pick of the prizes.": "获胜者可先挑奖品。",
    "The wizard recited a spell.": "巫师念了一道咒语。",
    "The woman trotted off to the wharf to get her medical kit.": "这个女人一溜小跑，去码头取药箱。",
    "The work is physically demanding.": "这工作需要有很好的体力。",
    "The workers balloted for a strike.": "工人对是否罢工进行无记名投票表决。",
    "The World Cup is virgin territory for Ecuador.": "世界杯对厄瓜多尔来说尚为一片全新的领域。",
    "The world desperately needs an effective WTO.": "世界急切需要一个有效的世贸组织。",
    "The wound was oozing blood.": "伤口流着血。",
    "The writing sloped backwards.": "那字迹向后斜了。",
    "The X-ray showed there was no break in his leg.": "X 光片显示他的腿没有骨折。",
    "The Yellow River surges onward like ten thousand horses galloping.": "黄河以万马奔腾之势滚滚向前。",
    "The young hearts continue to fill me with courage.": "年轻的心灵继续给我勇气。",
    'The youth said, "However difficult it may be, I will learn it."': "年轻人说：“不管有多难，我都要学。”",
    "The Zhaozhou Bridge features a novel structure and graceful shape.": "赵州桥结构新颖、造型优美。",
    "Their attitude, rather than reining him back, only seemed to spur Philip on.": "他们的态度非但没令菲利普回头，似乎只是激励他继续下去。",
    "Their baby's a dear little thing.": "他们的宝宝真是个小乖乖。",
    "Their bodies are sleek and compact.": "它们的身体光滑而紧实。",
    "Their brief is to undertake outreach work aimed at young African Americans.": "他们的任务是承担主动帮助年轻美国黑人的工作。",
    "Their emotions were much harder to regulate.": "他们的情绪更难调节。",
    "Their eyes met across the crowded room.": "他们隔着拥挤的房间目光相遇了。",
    "Their father treated them with indifference.": "他们的父亲对他们漠不关心。",
    "Their future was full of promise.": "他们的前途希望无穷。",
    "Their new album is out now.": "他们的新专辑现已面市。",
    "Their outward appearance seems rather appealing because they come in a variety of styles, textures, and colors.": "它们的外观看起来相当吸引人，因为它们有各种各样的风格、纹理和颜色。",
    "Their presentation put ours to shame.": "他们的演出使我们的相形见绌。",
    "Their savings can spare them a great deal of suffering and help to see them through the hard time.": "他们的积蓄可以使他们免受很多痛苦，帮助他们度过难关。",
    "Their views on this problem are identical.": "大家对于这个问题的看法是一致的。",
    "Their wish was to set a new farming standard.": "他们希望建立一个新的农业标准。",
    "Then along comes a thrilling new commodity.": "随之而来的是一种令人兴奋的新商品。",
    "Then came those magic moments in the rose garden.": "接着就是玫瑰园里的魔力时刻。",
    "Then the person who requested it won't be able to renew it.": "这样的话，那位已经借走的人就不能再续借这样东西了。",
    "Then there are the psychological benefits of a supportive partner.": "此外，伴侣的支持也会带来心理上的好处。",
    "There are 2.54 centimetres to an inch.": "一英寸等于2.54厘米。",
    "There are 31 days in May.": "五月有三十一天。",
    "There are about two thousand students in our school.": "我们学校大约有两千名学生。",
    "There are fears that the casualty toll may be higher.": "人们担心伤亡人数可能会更多。",
    "There are legends which say that the devil can turn himself into any bird except for a dove.": "在一些传说中，魔鬼可以变成任何一种鸟，除了鸽子。",
    "There are no longer any boring or repetitive tasks.": "不会再有任何无聊或重复的任务。",
    "There are plans to enlarge the recreation area.": "已经有了扩大娱乐场地的计划。",
    "There are several free hours every weekday.": "每个工作日都有几个小时的空闲时间。",
    "There are two good movies on TV tonight, but they clash.": "今晚电视有两部好电影，但播出时间有冲突。",
    "There are two reasons for this decision: firstly...": "做此决定理由有二：第一…",
    "There has already been a definite improvement.": "已经有了显著的改善。",
    "There has been a gradual change in the weather.": "天气在逐渐变化。",
    "There is a bewildering variety of software available.": "各种可供挑选的软件使人目不暇接。",
    "There is a bug in the software.": "软件出了故障。",
    "There is a certain amount of friendly rivalry between the teams.": "两队间有某种程度上的友好较量。",
    "There is a compulsory course in statistics.": "有一门统计学的必修课。",
    "There is a cord hanging from it.": "有根绳子挂在它上面。",
    "There is a direct train to the airport.": "有直达机场的列车。",
    "There is a hole in her glove.": "她手套上有个洞。",
    "There is a hypothesis that we sleep so that our brain can repair and refresh itself.": "有一种假设是，我们睡觉是为了让大脑自我修复和更新。",
    "There is a slight inaccuracy in this blueprint.": "这张蓝图有点不准。",
    "There is a superb 18-hole golf course 6 miles away.": "6英里外有个极好的18洞高尔夫球场。",
    "There is a trade-off between the benefits of the drug and the risk of side effects.": "在这种药的疗效和副作用之间有个权衡利弊的问题。",
    "There is always a flaw in the character of a tragic hero.": "悲剧主角总有性格上的缺点。",
    "There is more to good health than the mere absence of disease.": "健康不仅仅指不生病，还包括更多。",
    "There is no doubt that spaceflight entails risks, and to pioneer a new mode of travel is to face those risks, and to reduce them with the benefit of hard-won experience.": "毫无疑问，太空飞行是有风险的，而开创一种新的旅行方式就是要面对这些风险，并利用来之不易的经验来减少这些风险。",
    "There is no evidence that he broke the window.": "没有证据表明是他打破了窗户。",
    "There is no indication which way the vote could go.": "没有迹象表明投票的结果会怎么样。",
    "There is no pest here.": "这里没有害虫。",
    "There is no shelf life on intelligence.": "智慧永不过期。",
    "There is now hope of a cure.": "现在有望治愈了。",
    "There is strong evidence that both innovation and adoption of cleaner technology are strongly encouraged by higher fossil fuel prices.": "有强有力的证据表明，化石燃料价格的上涨有力地鼓励了清洁技术的创新和采用。",
    "There must be both individual effort and mutual help.": "既要各自努力， 也要彼此帮助。",
    "There she began to model in clay.": "她开始在那儿用黏土做模型。",
    "There she is, coming round the corner.": "她来了，绕过拐角过来了。",
    "There was a degree of solidarity and sisterhood among the women.": "这些女人之间具有一定程度的团结精神和姐妹情谊。",
    "There was a dent in the nearside wing.": "左边挡泥板上有一个凹痕。",
    "There was a fatal flaw in the plan.": "计划中有一个致命的缺陷。",
    "There was a pink tinge to the sky.": "天空略带一点淡淡的粉红色。",
    "There was a sharp knock on the door.": "敲门声大作。",
    "There was a stream at the bottom of the garden.": "花园尽头有一条小溪。",
    "There was a very basic similarity in our philosophy.": "我们的人生哲学在根本上很相似。",
    "There was ample time to get to the airport.": "有足够的时间到达机场。",
    "There was an appealing gravity to everything she said.": "她说的一切都带有一种吸引人的严肃与庄重。",
    "There was an infant squalling in the back of the church.": "教堂的后面有个婴儿大声啼哭的声音。",
    "There were several possibilities open to each manufacturer.": "每个制造商都有几种可能的选择。",
    "There you are ! I've been looking for you everywhere.": "原来你在这儿！我到处都把你找遍了。",
    "There's a banquet for you!": "这是为你准备的宴会！",
    "There's a hole in the thumb.": "手套的拇指上有个窟窿。",
    "There's a lot of evidence that oily fish, as distinct from fatty meat, has a beneficial effect.": "大量证据显示，含油的鱼与肥肉不同，具有益处。",
    "There's a reason tailored jackets are associated with being 'dressed for success'.": "定制的西装与“成功着装”联系在一起是有原因的。",
    "There's a welcome familiarity but also sometimes a slight suspicion that time has changed you both, and thus the relationship.": "有一种令你舒适的熟悉感，但有时你也会产生轻微的怀疑，怀疑时间已经改变了你们俩，你们的关系也不一样了。",
    "There's always been a stereotype about successful businessmen.": "对成功的商人们总有一种成见。",
    "There's enough here to feed an army.": "这儿的东西足以养活一支军队。",
    "There's no question that self-driving vehicles could be an enormous benefit.": "毫无疑问，自动驾驶汽车将带来巨大的利益。",
    "There's not a vestige of truth in the rumour.": "这个谣传毫无真实可言。",
    "There's not much meat on this chop.": "这块猪排上没什么肉。",
    "There's nothing better than a long soak in a hot bath.": "没有什么比好好地泡个热水澡更舒服的了。",
    "There's romance in the air.": "有种浪漫的气氛。",
    "These antibodies work against the measles virus.": "这些抗体能抗麻疹病毒。",
    "These are often very well received amongst mainstream music fans.": "这些作品常常深受主流音乐爱好者的喜爱。",
    "These books belong to the school library.": "这些书属于学校图书馆。",
    "These characteristics make spartina a valuable component of the estuaries where it occurs naturally.": "这些特点使自然生长的米草成为河口的宝贵组成部分。",
    "These clashes could develop into open warfare.": "这些冲突可能会发展成公开的战争。",
    "These complex formulae are beyond the grasp of the average pupil.": "这些复杂的公式是一般小学生不能理解的。",
    "These days we have more money and more leisure to enjoy it.": "如今我们有更多的钱和空闲时间来享受了。",
    "These flowers brighten the classroom.": "这些花使教室生辉。",
    "These ideas may seem tame today, but they were inflammatory in his time.": "这些想法今天看来也许是平淡乏味的，但在他那个时代却是很有煽动性的。",
    "These jeans need washing.": "这条牛仔裤该洗了。",
    "These measures are aimed at closing the gap between rich and poor.": "这些措施旨在缩小贫富差距。",
    "These new crops must also be more resistant to drought, heat and pests.": "这些新作物还必须具有更强的耐旱、耐热和抗虫害能力。",
    "These objects are defined as implicit because you do not have to explicitly declare them.": "这些对象之所以定义为隐式的，是因为您不必显式地声明它们。",
    "These objects comprise functions and data of the system.": "这些对象包含系统的功能和数据。",
    "These organisms reproduce parthenogenetically.": "这些生物体通过单性生殖进行繁殖。",
    "These people deserve to make more than the minimum wage.": "这些人应该得到高于最低工资的报酬。",
    "These plants flourish in a damp climate.": "这些植物在潮湿的气候下长势茂盛。",
    "These poems reveal her gentle side.": "这些诗显示出她温柔的一面。",
    "These results accord closely with our predictions.": "这些结果和我们的预测相当一致。",
    "These screws are metric.": "这些螺丝钉是用公制尺码制造的。",
    "These suits are designed to protect the wearer from cold shock as they enter the water.": "这些服装旨在避免穿戴者入水时发生冷休克。",
    "These trousers are a bit tight.": "这条裤子有点紧。",
    "These verses embody the characteristics of traditional Chinese poetry.": "春联的诗句体现中国传统诗词的特点。",
    "They accept the risks as part of the job.": "他们甘冒风险，把这当成工作的一部分。",
    "They accumulate essentially no body fat.": "它们基本上不积累身体脂肪。",
    "They adjust their goals accordingly.": "他们相应地调整自己的目标。",
    "They admired his gutsy and emotional speech.": "他们十分欣赏他坚定而饱含深情的讲话。",
    "They admit they are now desperate for a lucky break.": "他们承认现在非常渴望交上好运。",
    "They all cackled with delight.": "他们都高兴得嘎嘎地笑。",
    "They also mislead us on the methods and techniques.": "他们也在方法和技巧上误导我们。",
    "They appointed a new manager to coordinate the work of the team.": "为协调这个队的工作，他们任用了一位新经理。",
    "They are all passionately interested in environmental issues.": "他们都热衷于环境问题。",
    "They are curious and autonomous.": "他们充满好奇心，也很独立。",
    "They are desperate to erase the memory of that last defeat.": "他们急于抹去上次失败的记忆。",
    "They are genuinely kind-hearted.": "他们确实心地善良。",
    "They are going for a spring outing.": "他们要去春游。",
    "They are often available at a discount.": "它们经常可以以折扣价买到。",
    "They are priceless, unique and irreplaceable.": "它们是无价的、独一无二的，不可替代的。",
    "They are skilled debaters.": "他们是娴熟的辩论家。",
    "They are very delicious and tasty.": "它们非常美味可口。",
    "They arouse the interest of all the readers.": "它们引起了所有读者的兴趣。",
    "They attach great importance to the project.": "他们高度重视这个项目。",
    "They began the long slow haul to the summit.": "他们踏上了攀登顶峰的漫长行程。",
    "They both love outdoor pursuits.": "他们俩都喜欢户外活动。",
    "They called in a psychologist to give an independent opinion.": "他们征询一位心理学家的独立意见。",
    'They called the event "a tribute to heroes," which was a nice touch.': "他们把这次活动称为“向英雄致敬”，这是个点睛妙笔。",
    "They came in flocks to see the procession.": "他们成群结队来看游行队伍。",
    "They can communicate even when they strongly disagree.": "他们即使是在有较大分歧时也能相互交流。",
    "They can even distinguish their mother's voice from that of a female stranger.": "他们甚至可以分辨出哪一个是自己母亲的声音，哪一个是陌生女性的声音。",
    "They cited Alex's refusal to return to the marital home.": "他们援引了亚历克斯拒绝重返婚后住所这一事实为证。",
    "They collaborate and innovate.": "他们合作并创新。",
    "They commenced a systematic search.": "他们开始了系统的搜查。",
    "They could fight shoulder-to-shoulder against a common enemy.": "他们能同心协力地抗击一个共同的敌人。",
    "They could provide a ray of hope amid the general economic gloom.": "他们能在普遍的经济低迷中带来一丝希望。",
    "They could readily recognize their owner simply by looking.": "它们仅凭目视就能轻松认出自己的主人。",
    "They couldn't restrain their excitement.": "他们无法抑制他们的兴奋之情。",
    "They cover preventative care for the local resident.": "他们为当地居民提供预防保健服务。",
    "They decided to go hiking this weekend.": "他们决定这周末去徒步旅行。",
    "They deem travel an important part of their life.": "他们认为旅行是他们生活中重要的一部分。",
    "They did not need to smash paint and canvas; they went beyond this to smash the whole continuity of logical thought.": "他们不需要打碎颜料和画布；他们超越了这一点，打碎了整个逻辑思维的连续性。",
    "They do not have sufficient stock to cater to the sudden increase in demand.": "他们没有足够的库存来满足突然增长的需求。",
    "They dreamed of travelling to foreign lands.": "他们梦想去外国旅游。",
    "They ended by making themselves miserable.": "他们到头来把自己弄惨了。",
    "They ended the discussion on a note of optimism.": "他们在乐观的调子中结束了讨论。",
    "They engage themselves in positive recollection.": "他们投入到积极的回忆中。",
    "They enjoy a night out occasionally.": "他们偶尔出去玩上一个晚上。",
    "They espoused the notion of equal opportunity for all in education.": "他们赞同在教育方面人人机会均等的观念。",
    "They examined the results with an electron microscope.": "他们用电子显微镜观察实验结果。",
    "They export their products to markets throughout the world.": "他们把产品出口到世界各地的市场。",
    "They failed to pierce the Liverpool defence.": "他们未能突破利物浦队的防线。",
    "They farm dairy cattle.": "他们饲养奶牛。",
    "They fasten with a drawstring.": "它们是用拉绳系紧的。",
    "They felt relieved at this prospect.": "看到这样的前景，他们放心了。",
    "They find it rather troublesome to do so.": "他们觉得这样做很麻烦。",
    "They fought a long battle against prejudice and ignorance.": "他们同偏见与无知进行了长期的斗争。",
    "They gave Lavalle the thumbs-up sign.": "他们给拉瓦列做了一个竖起大拇指的手势。",
    "They got drunk on vodka.": "他们喝伏特加酒醉倒了。",
    "They got through a sack of potatoes.": "他们把一麻袋土豆吃完了。",
    "They had a dog named horsepower.": "他们有一只名叫马力的狗。",
    "They had a quiet wedding.": "他们举行了不事铺张的婚礼。",
    "They had a wonderful lunch of salmon salad and roast venison.": "他们吃了一顿很棒的午餐，有鲑鱼沙拉和烤鹿肉。",
    "They had a wonderful view over the park.": "他们放眼望去，把公园美丽的景色尽收眼底。",
    "They had faced one difficulty after another with bravery and dedication.": "他们曾以勇敢与执著面对了一个又一个困难。",
    "They had laid the groundwork for future development.": "他们为此后的发展奠定了基础。",
    "They had struck oil!": "他们开采出了石油！",
    "They had the foresight to invest in new technology.": "他们有投资新技术的先见之明。",
    "They have a cool time online.": "他们在网上玩得很开心。",
    "They have a policy of zero tolerance for sexual harassment.": "他们对性骚扰采取零容忍态度。",
    "They have become increasingly health-conscious.": "他们的健康意识越来越强。",
    "They have extended the deadline by twenty-four hours.": "他们已经将最后期限延长了24小时。",
    "They have no way to dispose of the hazardous waste they produce.": "他们没法处理那些由他们制造出来的危害性废弃物。",
    "They have three small children.": "他们有三个年幼的孩子。",
    "They have two children aged six and nine.": "他们有两个小孩，一个六岁，一个九岁。",
    "They help them relate their choice to its intended use.": "他们帮助他们把选择与预期用途联系起来。",
    "They help us to define and understand our problems and find solutions to them.": "他们帮助我们界定和理解我们的问题，并找到解决方案。",
    "They incidentally annoy their friends.": "他们无意间惹恼了他们的朋友。",
    "They inhabit reed huts built on stilts above the water.": "他们居住在建在水中木桩上的芦苇草屋里。",
    "They insist they were in Afghanistan to help the poor, not to convert them.": "他们坚称，他们来阿富汗是为了帮助穷人，而不是让他们改变信仰。",
    "They intervened promptly lest their dispute escalate.": "他们迅速介入，以免争端升级。",
    "They lay broiling in the sun.": "他们躺在太阳底下几乎要晒熟了。",
    "They lead a quiet life.": "他们过着平静的生活。",
    "They listened to the rush of the sea below.": "他们听着下面汹涌澎湃的海浪声。",
    "They live in a wealthy suburb of Chicago.": "他们住在芝加哥郊区的一处富人区。",
    "They live on the outskirts of Milan.": "他们住在米兰市郊。",
    "They located the ship by radar.": "他们通过雷达确定了船只的位置。",
    "They look like stars to the naked eye.": "用肉眼看上去它们像星星。",
    "They met by pure chance.": "他们相遇纯属偶然。",
    "They must commit to spending time with their older neighbours.": "他们必须承诺与年长的邻居共度时光。",
    "They need 12 votes to override his veto.": "他们需要12票来推翻他的否决。",
    "They need to swallow it whole.": "他们需要整个吞下去。",
    "They overstayed their visa.": "他们居留超过了签证期限。",
    "They pay $150 a day plus overtime.": "他们支付每天150元的报酬，外加加班费。",
    "They plan to extend the library opening hours.": "他们计划延长图书馆的开放时间。",
    "They planned to march on and liberate the city.": "他们打算继续前进解放这座城市。",
    "They practiced the dance until it was perfect.": "他们反复练舞，直到尽善尽美为止。",
    "They promised to legislate to protect people's right to privacy.": "他们承诺立法保护公民的隐私权。",
    "They raised public awareness of the possible causes of heart disease.": "他们提高了公众对心脏病潜在诱因的认识。",
    "They ran the story under the headline 'Home at last!'.": "报纸刊登这个报道的大标题为“终于回家了！”。",
    "They rated him highly as a colleague.": "作为同事，他们对他评价甚高。",
    "They rejoiced to see their son well again.": "他们看到儿子恢复了健康，无比高兴。",
    "They rendered the school unique in the district.": "它们使这所学校在该地区独树一帜。",
    "They resent the implication that they have behaved irresponsibly.": "他们对那种暗示他们的行为不负责任的言论非常不满。",
    "They rose to applaud the speaker.": "他们起立向演讲者鼓掌。",
    "They scored five goals in the first half of the match.": "他们在上半场进了5个球。",
    "They serve good pub grub there.": "他们那儿供应上好的酒吧食物。",
    "They set the machinery in motion.": "他们将机器开动起来。",
    "They share the housework equally.": "他们平均分担家务。",
    "They showed great perseverance in the face of difficulty.": "他们面对困难表现了坚强的毅力。",
    "They sold it easily and made a hefty profit.": "他们毫不费力地卖掉了它，得到了一笔可观的利润。",
    "They soon discovered a mutual interest in music.": "他们很快发现对音乐有着共同的兴趣。",
    "They start work at dawn.": "天一亮他们就开始干活了。",
    "They starved but only could eat a piece of stale bread every day.": "他们饿了，但每天只能吃一块不新鲜的面包。",
    "They subtract this loan balance from the sale price and you get cash to buy another house.": "他们从售房价格里减去这个贷款余额，然后你就可以得到现金去买另一个房子。",
    "They take great pride in their heritage.": "他们为自己的传统感到十分自豪。",
    "They take touching as a cultural norm in social interactions.": "他们将触碰视为社会交往中的一种文化规范。",
    "They talked amiably and easily about a range of topics.": "他们亲切而又轻松地谈着一系列的话题。",
    "They threatened him with a lawsuit.": "他们以诉讼来威胁他。",
    "They thrust him into the back of a jeep.": "他们把他猛推入吉普车的后部。",
    "They told me about isolation and public apathy.": "他们向我讲述了孤立感与公众的冷漠。",
    "They tried in vain to persuade her to go.": "他们极力劝说她去，但枉费了一番口舌。",
    "They tried to solve the conflict peacefully.": "他们试图和平解决冲突。",
    "They try to exploit consumers' memories for their products as early as possible.": "它们试图尽早利用消费者对其产品的记忆。",
    "They use a swipe card to go in and out of their offices.": "他们使用磁卡进出办公室。",
    "They use conflict as a catapult to high performance.": "他们利用冲突让自己的表现更上一层楼。",
    "They vanished into the haze near the horizon.": "他们消失在地平线附近的薄雾中。",
    "They voted to cease strike action immediately.": "他们投票决定立即停止罢工。",
    "They walked down the staircase together.": "他们一起沿楼梯通道往下走。",
    "They want less passive ways of filling their time.": "他们需要不那么消极的方式来打发时间。",
    "They want to raise money for animal protection.": "他们想为动物保护筹集资金。",
    "They wanted to initiate a discussion on economics.": "他们想发起一次关于经济学的讨论。",
    "They watched the bus disappear into the distance.": "他们注视着公共汽车消失在远方。",
    "They went bankrupt in 1993.": "他们于1993年破产。",
    "They went on an adventure in the mountains.": "他们去山里探险了。",
    "They were almost the same height and they moved perfectly in step.": "他们身高相仿，而且走路的步伐也完全一致。",
    "They were caught flat-footed by the attack.": "他们冷不防遭到了攻击。",
    "They were chilled by the icy wind.": "凛冽的寒风吹得他们遍体冰凉。",
    "They were elated at the result.": "他们对这一结果感到欢欣鼓舞。",
    "They were flying at high altitude.": "他们正在高空飞行。",
    "They were granted refugee status.": "他们获得了难民身份。",
    "They were impatient at the delay.": "他们对拖延不耐烦了。",
    "They were married by the local priest.": "本地牧师为他们主持了婚礼。",
    "They were no longer using mules and horses to plough their fields.": "他们那时已不再用骡子和马来犁地了。",
    "They were rescued by a passing cruise ship.": "他们被一艘经过的游轮救起。",
    "They were socially inferior to him.": "他们在社会地位上不如他。",
    "They were whispering endearments to each other.": "他们彼此低声倾吐着爱慕之情。",
    "They would resist any limitation of their powers.": "他们会抵制对他们权力的任何限制。",
    "They yelled with excitement.": "他们兴奋得喊叫起来。",
    "They'll be able to furnish you with the rest of the details.": "他们将能够给你提供其余的细节。",
    "They're a great bunch of guys.": "他们是一群很棒的小伙子。",
    "They're all those who, far from being overworked, actually seek more hours.": "他们都是那些非但没有过度工作，反而要求更多工作时间的人。",
    "They're not twins, but they're very alike.": "他们俩不是双胞胎，却十分相像。",
    "They're on their honeymoon.": "他们正在度蜜月。",
    "They're top of the league.": "他们是联赛的领头羊。",
    "They've done everything they can possibly think of.": "凡是可能想得到的，他们都已经做了。",
    "They've increased the price by 50%.": "他们已经把价格提高了50%。",
    "They've revivified rhythm and blues singing by giving it dance beats.": "他们在蓝调歌曲中加入了舞曲节奏，使之变得更具活力。",
    "They've taken up golf.": "他们学起打高尔夫球来了。",
    "Thing is that it's very difficult to classify.": "问题是很难进行分类。",
    "Think dark jeans with a bright polka-dot top, or contrast a nude shift dress with a tailored spotty jacket.": "考虑一下深色牛仔裤搭配明亮色系的圆点上衣，或者是以裸色直筒连衣裙和显腰身的圆点外衣对比。",
    "Thirty students will compete for the prize.": "三十名学生将角逐这个奖项。",
    'This "smooths" the labor market and ultimately creates more jobs for locals.': "这使劳动力市场更加平稳，最终为当地人创造了更多的就业机会。",
    "This advice was to prove valuable.": "这忠告证明是有益的。",
    "This allows the server to attain its maximum performance for the test.": "这允许服务器在进行测试时获得最大性能。",
    "This approach lets both teams work simultaneously, with their interaction defined by the shared contract of the interface.": "这种方法允许两个团队同时工作，他们的交互由接口的共享契约定义。",
    "This area has been christened 'Britain's last wilderness'.": "这个地区被命名为“英国最后的荒野”。",
    "This barrel holds 25 litres.": "这只桶能盛25升。",
    "This book has a preface written by the author.": "这本书有作者写的序言。",
    "This book is a treasure chest of information.": "这本书是一个信息的宝库。",
    "This book is a well balanced biography.": "这是一本很公正的传记。",
    "This book was enormously influential.": "这本书影响极大。",
    "This box contains old letters and photos.": "盒子里装着旧信件和照片。",
    "This brand of shampoo is my favorite.": "我最喜欢这个品牌的洗发水。",
    "This bridge connects the two villages.": "这座桥连接着两个村庄。",
    "This campaign is one of the most successful in the history of advertising.": "这一宣传活动是广告史上最为成功的活动之一。",
    "This can become a driving force for social advance.": "这能成为社会前进的动力。",
    "This can help develop understanding, acceptance and appreciation of diversity.": "这有助于培养他们对多样性的理解、接受和欣赏的能力。",
    "This carpet stains easily.": "这块地毯不耐脏。",
    "This coffee has a smooth, rich taste.": "这种咖啡味道醇厚。",
    "This company deals fairly with every client.": "这家公司公正地对待每位客户。",
    "This condition is more prevalent in women than in men.": "这种情况在女性中比在男性中更为普遍。",
    "This could seriously injure the company's reputation.": "这会严重损害公司的声誉。",
    "This could set a new fashion.": "这或许会开创一种新时尚呢。",
    "This creature's fur is short, dense and silky.": "这种动物的毛短、浓密且柔顺。",
    "This decision signified a radical change in their policies.": "这个决定表明了他们的政策发生了根本的变化。",
    "This design aims for harmony of form and function.": "这个设计旨在使形式和功能协调一致。",
    "This digital audio player supports multiple formats.": "这台数字音频播放器支持多种格式。",
    "This dish is not salty enough.": "这个菜不够咸。",
    "This drug is known to have adverse side effects.": "众所周知，这种药具有不良副作用。",
    "This experience was very valuable to me.": "这段经历对我来说非常宝贵。",
    "This fellow is incredible!": "这家伙神了!",
    "This formula is used to calculate the area of a circle.": "这个公式用于计算圆的面积。",
    "This function allows you to cut and paste text.": "本功能可使你剪切并粘贴文本。",
    "This gadget isn't much good.": "这小玩意儿没多大用处。",
    "This garment must be dry-cleaned only.": "这件衣服只可干洗。",
    "This gas is highly poisonous.": "这种气体有剧毒。",
    "This gave me a clue as to the source of the problem.": "这给了我一个关于问题根源的线索。",
    "This headmaster is very modest.": "这位校长很谦虚。",
    "This highly visible hue is found on everything from bumblebees to school buses, traffic signs to highlighters.": "从大黄蜂到校车，从交通信号到标记笔，这种高度可见的色调随处可见。",
    'This includes creating a new "responsibility deal" with business, built on social responsibility, not state regulation.': "这包括与企业达成一项新的“责任协议”，而这份协议是建立在社会责任而非国家监管的基础上。",
    "This is a great improvement on your previous work.": "你的工作比先前有很大进步。",
    "This is a massive loophole.": "这是一个巨大的漏洞。",
    "This is a matter of some urgency.": "这件事相当紧迫。",
    "This is a necessary consequence of progress.": "这是发展的必然后果。",
    "This is a smooth, strongly built highway.": "这条公路坚实平整。",
    "This is a timely rain indeed.": "这场雨下得真及时呀！",
    "This is an expression of congratulation.": "这是表达祝贺的方式。",
    "This is an important step toward a nuclear-free world.": "这是向无核世界跨出的重要的一步。",
    "This is an odd conjunction.": "这是一个奇怪的组合。",
    "This is an opportunity to enhance the reputation of the company.": "这是提高公司声誉的机会。",
    "This is my husband, Steve.": "这位是我的丈夫，史蒂夫。",
    "This is not invariably the case.": "事情并非总是如此。",
    "This is not just another disaster movie—it's a masterpiece.": "不能说它只是又一部灾难片—它是一部杰作。",
    "This is the complete cycle our bodies are naturally geared to undergo within the passage of a twenty-four-hour day.": "这是我们的身体在一天24小时内要自然经历的完整周期。",
    "This is the process whereby helpers provide reassurance to clients that what they are experiencing is not abnormal or atypical, but is a normal reaction shared by others when facing such circumstances.": "在这一流程中，帮扶者向服务对象说明，他们当下的经历并非反常或特例，而是其他人在面对此类处境时也会产生的正常反应。",
    "This is the proudest moment of my life.": "这是我生命中最荣耀的时刻。",
    "This is the sum of my achievements so far.": "这就是我目前的全部成就。",
    "This is your chance to convey boundless enthusiasm for the subject.": "这是一个表达你对所选学科无限热情的机会。",
    "This isn't a genuine antique—you've been done.": "这不是真正的古董—你上当了。",
    "This jacket is just my size.": "这件夹克正合我的尺码。",
    "This jar will hold a kilo.": "这个罐子能盛一千克。",
    "This knife needs sharpening.": "这把刀需要磨了。",
    "This line doesn't scan.": "这一行不合韵律。",
    "This little ball of gold weighs a quarter of an ounce.": "这个小金球重0.25盎司。",
    "This machine won't let you down.": "你尽管放心，这台机器不会出毛病。",
    "This makes an excellent hot main dish.": "这就是一道绝好的热主菜。",
    "This material is 45% nylon.": "这种材料含45%的尼龙。",
    "This means that not only clothing but lipstick, nails, and even hair will all be worn in various shades of berry red.": "这意味着，不仅仅是服装，而且口红、指甲油甚至头发的颜色都将被涂成不同深浅的浆果红色。",
    "This meat is extremely tender.": "这肉嫩得很。",
    "This morning I saw a cop with a dog.": "今天早上我看见一个警察带着一只狗。",
    "This morning, I went to a restaurant famous for its brunch buffet.": "今天早上，我去了一个以自助早午餐而闻名的餐厅。",
    "This neighbour crewed on a ferryboat.": "这位邻居在一艘渡船上当船员。",
    "This new comedy deserves a warm welcome.": "这出新喜剧值得受到热烈欢迎。",
    "This new evidence will prove their innocence.": "这一新的证据将证明他们的清白。",
    "This option is preferable to any other.": "这个选择比其他任何一个都好。",
    "This pen is useless.": "这支笔没用了。",
    "This piece of equipment is an exciting new development.": "这台设备是一项振奋人心的最新研究成果。",
    "This plant blooms between May and June.": "这种植物在五六月间开花。",
    "This planted the seeds of doubt in my mind.": "这件事在我心中播下了怀疑的种子。",
    "This project is designed to help homeless people.": "这个项目旨在帮助无家可归的人。",
    "This provided a solid foundation for their marriage.": "这为他们的婚姻提供了坚实的基础。",
    "This puts stress on the bud eventually bursting it open.": "这会给花蕾施加压力，最终迫使它开花。",
    "This quaint custom should be revived.": "应该恢复这一独特的风俗。",
    "This quiz is just for fun.": "这个测验只是为了好玩。",
    "This recipe is foolproof—it works every time.": "这个食谱绝对管用，每次都万无一失。",
    "This region is steeped in tradition.": "这个地区有着深厚的传统。",
    "This remarkable technology provides far greater clarity than conventional x-rays.": "这一非凡技术提供了比传统的X光要高得多的清晰度。",
    "This room is as hot as a furnace.": "这个房间热得像火炉一样。",
    "This room is twice the length of the kitchen.": "这个房间的长度是厨房的两倍。",
    "This sauce has lumps in it.": "这调味汁里有结块。",
    "This should be the prime of our lives.": "这应该是我们人生的黄金时期。",
    "This spark is the strength of conviction.": "这个火花就是信念的力量。",
    "This suit is a steal at $80.": "这套西服只卖80元，跟白给差不多了。",
    "This suitcase doesn't lock.": "这手提箱锁不上。",
    "This synchronous behavior proved to be an immense advantage.": "这种同步行为已被证明有着巨大的优势。",
    "This ticket does not entitle you to travel first class.": "你拿这张票不能坐头等舱。",
    "This variation shows up in the trees growth rings.": "这种变化表现在树木的年轮中。",
    "This vase has been preserved intact.": "这个花瓶保存得完好无损。",
    "This voice made the boys gasp and quake.": "这个声音吓得孩子们喘不过气来，直发抖。",
    "This ware is suitable for decorative purpose but unsuitable for utility.": "这种器皿中看不中用。",
    "This was a clear-cut case of the original land owner being in the right.": "这是一起明显的原土地所有者有理的案件。",
    "This was a deliberate piece of misinformation.": "这是一条故意提供的虚假消息。",
    "This was a nasty attack and the woman is still very shocked.": "这是一次严重的袭击，这个女人仍然感到非常震惊。",
    "This was a predictable reaction, given the bitter hostility between the two countries.": "考虑到两国之间的强烈敌意，这种反应是可以预见的。",
    "This was no ordinary meeting.": "这次会议非同小可。",
    "This was the germ of a book.": "这是一本书的创作萌芽。",
    "This was their fourth successive win.": "这是他们连续第四次获胜。",
    "This will amuse you.": "这个会逗你笑的。",
    "This will enable the audience to sit in comfort while watching the shows.": "这能使观众看演出时舒服地坐着。",
    "This will involve a huge transition to low-carbon energy systems.": "这将涉及到向低碳能源系统的巨大转变。",
    "This wine is best served chilled.": "这种葡萄酒冰镇后饮用最佳。",
    "This would be a daunting undertaking.": "这将是一个艰巨的任务。",
    "This would cause problems if you tried to correlate sent and received messages.": "这将导致您在试图关联发送与接收消息时产生问题。",
    "This year's harvest is even better than last year's.": "今年的收成比去年还要好。",
    "This yogurt comes in ten different flavours.": "这种酸奶有十种不同的味道。",
    "Those who violate traffic regulations should be punished.": "那些违反交通规则的人应该受到惩罚。",
    "Though the town was quiet and remote, they felt very happy.": "虽然小城幽静而偏僻，但他们感觉很幸福。",
    "Thousands of people crowded the narrow streets.": "成千上万的人把狭窄的街道挤得水泄不通。",
    "Three and three is six.": "三加三等于六。",
    "Through the aperture he could see daylight.": "通过这个孔隙他能看到日光。",
    "Thunder exploded overhead.": "雷声在头顶上炸开。",
    "Thursday is market day.": "星期四是赶集日。",
    "Ticket prices include your flight and onward rail journey.": "票价包括您的飞行航程和接续的铁路旅费。",
    "Tigers are flesh-eating animals.": "虎是食肉动物。",
    "Tim climbed on to the garage roof.": "蒂姆爬到车库的房顶上。",
    "Time dragged terribly.": "时间过得真慢。",
    "Times are hard for the unemployed.": "对失业者来说，时世艰难。",
    "To err is human...": "犯错人皆难免…",
    "To get you started, we have asked five successful writers to reveal some of the tricks of the trade.": "为了帮你起步，我们请了5位成功作家来揭示一些诀窍。",
    "To increase the likelihood of success, one should set realistic goals and work persistently towards them.": "为了增加成功的可能性，人们应该设定现实的目标并坚持不懈地朝着目标努力。",
    "To its credit, the FAO immediately owned up to its error.": "值得赞扬的是，粮农组织随即承认了错误。",
    "To keep eating fish at the current rate, we're definitely going to need to keep aquaculture developing.": "要想保持目前的鱼类食用量，我们肯定需要不断发展水产养殖。",
    "To organize and administrate the activities of AD publishing and AD operation.": "组织管理广告发布与广告经营活动。",
    "To our satisfaction, the hotel will compensate us for our loss.": "令我们感到满意的是，酒店会补偿我们的损失。",
    "To produce and sustain this growth, they must expend vast amounts of energy.": "他们必须要消耗巨大的能量来制造和维持这种增长。",
    "To prove it, here's a card trick to amaze your friends in the pub.": "为了证明这一点，这里有一个纸牌魔术能让你在酒吧里的朋友们啧啧称奇。",
    "To some extent, the paler aerosol can provide sites for water to condense.": "在某种程度上，这些浅色的气溶胶可以提供水凝结的场所。",
    "To some people, this looks like an overdue invitation.": "对某些人来说，这就像个迟到的邀请。",
    "To stay fit off season, I play tennis or football.": "为了在休赛期间保持状态，我常打网球或踢足球。",
    "Today is a historic occasion for our country.": "今天是我国具有历史意义的日子。",
    "Today is her tenth birthday.": "今天是她的十岁生日。",
    "Today there's a consensus that we need to build renewable power.": "今天，人们一致认为我们需要建设可再生能源。",
    "Today, mobile payment is very convenient.": "如今，移动支付非常方便。",
    "Today's our wedding anniversary.": "今天是我们的结婚纪念日。",
    "Today's silicon chip-based computers can't come close.": "现今的基于芯片的计算机根本比不上。",
    "Tom made a fool of himself.": "汤姆出洋相了。",
    "Tonight it's my turn to cook.": "今晚轮到我做饭。",
    "Tonight will be cloudy.": "今天夜间多云。",
    "Too much sun can damage your skin.": "过度日晒会损伤皮肤。",
    "Too often he only absorbs half the information in the manual.": "通常，他对手册里的信息只是一知半解。",
    "Toolbelts free both hands and lessen the risk of dropping hammers.": "工具带解放了双手，并减少了锤子掉落的危险。",
    "Total independence is a dominant thing in our culture.": "独立自主在我们的文化中占主导地位。",
    "Towering mountains separate her village from the world outside.": "高耸的山脉将她的村庄与外界隔开。",
    "Traditional handicraft techniques are being steadily improved.": "传统的手工艺技术不断革新。",
    "Traffic in the town has dropped off since the bypass opened.": "这条旁道通车后，城里来往的车辆就减少了。",
    "Training is an investment not a cost.": "培训是一种投资而不是一种花费。",
    "Trains are taking a lot of freight that used to be routed via trucks.": "火车正在运送过去由卡车运送的大批货物。",
    "Translations are extracted from TM databases when a number of fragments above the required similarity percentage match database entries.": "当大量相似度高于要求百分比的片段与数据库条目匹配时，就会从翻译记忆库中提取对应译文。",
    "Trial subscription is offered.": "提供试用订阅。",
    "Trick or treat! I'm a ghost.": "不给糖果就捣乱。我是一个幽灵。",
    "True friendships stand the test of time.": "真正的友谊经得起时间的考验。",
    "True marriage requires us to show trust and loyalty.": "真正的婚姻有赖于我们表现出信任与忠诚。",
    "Trust is fundamental to life.": "信任是生活的基础。",
    "Trust me, I'm an intern.": "相信我，我是一名实习生。",
    "Try not to let negative thoughts take over.": "尽量别受消极的想法左右。",
    "Try shortening your stride when you run.": "试着在奔跑的时候缩短步幅。",
    "Try to avoid eating too much sugar.": "尽量别吃太多糖。",
    "Try to imagine your life being illiterate.": "试想一下文盲的生活。",
    "Try to see it from her perspective.": "试着从她的角度看这件事。",
    "Try to stay calm during the interview.": "面试时尽量保持冷静。",
    "Tuesday was a fine, clear and calm day.": "星期二是晴空万里、风和日丽的一天。",
    "Turkey plans to harness the waters of the Tigris and Euphrates rivers for big hydro-electric power projects.": "土耳其计划利用底格里斯河与幼发拉底河的水来建造大型水力发电工程。",
    "Turn off your phone so you can concentrate on studying.": "关掉手机，这样你就能专心学习了。",
    "Turn the smartphone off and decide to live consciously.": "关掉智能手机，有意识地生活。",
    "Turner is a writer and critic.": "特纳是一位作家和评论家。",
    "Twenty cents is a fifth of one dollar.": "二十美分是一美元的五分之一。",
    "Twenty minus one is nineteen.": "二十减一等于十九。",
    "Two alert scientists spotted the mistake.": "两个警觉的科学家发现了这个错误。",
    "Two lawyers were told not to leave the building but no reason for this instruction was given.": "两位律师被告知不要离开这座建筑，但没被告知这一指示的原因。",
    "Two men tried to hijack a plane on a flight from Riga to Murmansk.": "两名男子试图劫持一架从里加飞往摩尔曼斯克的飞机。",
    "Two of our greatest strengths are diversity and community.": "我们的两个最大优点是多样性和团体精神。",
    "Two passengers are still trapped in the wreck.": "有两名乘客仍被困在失事的车辆里。",
    "Two plus five is seven.": "二加五等于七。",
    "Ty asks how to defrost a hot dog bun.": "泰问如何解冻热狗面包。",
    "Undaunted by the scale of the job, Lesley set about planning how each room should look.": "莱斯利没有被该工程的规模所吓倒，开始规划每个房间的陈设。",
    "Under lobby pressure, George Osborne favors rural new-build against urban renovation and renewal.": "在游说者的压力下，乔治·奥斯本赞同农村的新建工程，而不是城市的改造和更新。",
    "Under such conditions, the destructive effects of bacteria are diminished.": "在这种条件下，细菌的破坏作用就会减弱。",
    "Unfortunately we lack the resources to modernize.": "遗憾的是我们缺乏现代化所需的财力。",
    "University campuses are often the bellwether of change.": "大学校园往往引领变革的新潮。",
    "Unleaded petrol rose more than a penny a gallon.": "无铅汽油每加仑涨了一个多便士。",
    "Unlike Confucius, Socrates was not asked by rulers how to govern effectively.": "与孔子不同，苏格拉底没有被统治者问及该如何有效治理国家。",
    "Unlike meditation, craft activities result in tangible and often useful products that can enhance self-esteem.": "与冥想不同的是，手工活动会产生有形的、往往有用的产品，这些产品可以增强自尊。",
    "Unlike the multitude of elixirs being touted as the latest anti-aging cure, CR mimetics would alter fundamental processes that underlie aging.": "与众多被吹捧为最新抗衰老疗法的长生不老药不同，CR 模拟剂将改变构成衰老基础的基本过程。",
    "Until now, the wing colors of many flies and wasps were dismissed as random iridescence.": "直到现在，许多苍蝇和黄蜂的翅膀颜色仍被视为随机的虹彩。",
    "Upbringing plays an important part in determining a person's character.": "后天培养对于一个人性格的形成起着重要作用。",
    "Upon a negative decision, the applicant loses the protection offered by Belgian law.": "一旦得到否定裁决，申请人就失去了比利时法律所给予的保护。",
    "Use a genuine fish knife and fork if possible as they are designed to cut through the flesh but not the bones.": "如果可能的话，使用一副真正的鱼刀和鱼叉，因为它们是专门设计用来切鱼肉而非鱼骨的。",
    "Van Gogh had a major influence on the development of modern painting.": "凡·高对现代绘画的发展有着重大的影响。",
    "Verily I say unto you, that one of you shall betray me.": "我实在告诉你们，你们中有个人要背叛我了。",
    "Very small toys can choke a baby.": "很小的玩具可使婴儿窒息。",
    "Viewing is by appointment only.": "参观须预约。",
    "Vines spiralled upward toward the roof.": "藤蔓螺旋式向上朝屋顶生长。",
    "Violence begets violence.": "暴力招致暴力。",
    "Visitors came from near and far.": "游客来自四面八方。",
    "Vitamin deficiency in the diet can cause illness.": "饮食中缺乏维生素可能导致疾病。",
    "Vroom! A sports car roared past.": "呜的一声，一辆跑车疾驶而过。",
    "Wait! Don't hang up!": "等等！别挂断电话！",
    "Wake up! It's eight o'clock.": "醒醒吧！已经八点钟了。",
    "Warren was an adventurous businessman.": "沃伦是一位有冒险精神的商人。",
    "Was that remark directed at me?": "那话是冲着我来的吗？",
    "Was the camel carrying corn?": "那头骆驼驮的是谷物吗？",
    "Water dripped into a basin at the back of the room.": "水滴入房间后面的一个盆里。",
    "Water enters air via evaporation.": "水通过蒸发进入空气。",
    "Water gushed out of the pipe.": "水从管子中涌出。",
    "Water had started to leak into the cellar.": "水已开始渗入地下室。",
    "Water is essential for life.": "水是生命所必需的。",
    "Water sprang from the fountain.": "水从喷泉中涌出。",
    "Water washed over the deck.": "水从甲板上流过。",
    "We advocate recycling papers and plastics.": "我们提倡循环利用纸张和塑料。",
    "We aim to help the poorest families.": "我们的目标是接济最贫困的家庭。",
    "We aim to maintain high standards of customer care.": "我们的宗旨是始终以高标准为顾客服务。",
    "We all desire health and happiness.": "我们都渴望健康和幸福。",
    "We all have to learn to handle stress.": "我们都得学会调节压力。",
    "We all need to look for ways to reduce our carbon footprint.": "我们都需要寻找减少我们碳足迹的办法。",
    "We all need variety in our diet.": "我们都需要饮食多样化。",
    "We all send our best wishes for the future.": "我们都对未来致以最好的祝愿。",
    "We all wish you a long and happy retirement.": "我们大家祝愿你的退休生活长久而幸福。",
    "We always dine out at weekends.": "我们周末总是在外吃饭。",
    "We always eat turkey on Thanksgiving.": "我们过感恩节时总是吃火鸡。",
    "We appreciate your input into this project.": "我们感谢您对这个项目的投入。",
    "We are all to a great extent the products of our culture.": "我们在很大程度上都是本土文化的产物。",
    "We are chiefly concerned with improving educational standards.": "我们主要关心的是提高教育水平。",
    "We are concerned about the child's welfare.": "我们关注那个孩子的福祉。",
    "We are confident of a successful outcome.": "我们相信会有圆满的结果。",
    "We are equal in every way.": "我们在各方面都是平等的。",
    "We are finally clear of debt.": "我们终于偿清了债务。",
    "We are generally very conscientious about our work.": "我们一般对工作都是很认真的。",
    "We are happy to donate to bona fide charitable causes.": "我们很乐意向真正的慈善事业捐赠。",
    "We are here to protect and assist the weak and infirm.": "我们来这里保护和帮助病弱者。",
    "We are making slow but steady progress.": "我们虽然缓慢但是在稳步前进。",
    "We are moving out of the age of the visual into the age of the aural and tactile.": "我们正在退出视觉的时代，进入听觉和触觉的时代。",
    "We are now into the second half of the parliament.": "我们现已进入了本届议会的后半任期。",
    "We are so close!": "我们就快完成了！",
    "We are taking steps to prevent pollution.": "我们正在采取措施防止污染。",
    "We are the inheritors of a great cultural tradition.": "我们是一个伟大文化传统的继承者。",
    "We arrived home at dusk.": "我们于黄昏时分到家了。",
    "We await your command.": "我们等待你的口令。",
    "We bless your holy name, O Lord.": "主啊，我们颂扬您的圣名。",
    "We can catch the early morning train.": "我们能赶上清晨的那班火车。",
    "We can communicate with friends online.": "我们可以在网上和朋友交流。",
    "We can distinguish one kind of substance from another by its properties.": "我们可以根据物质的特性把一种物质与另一种物质辨别开来。",
    'We can figure out how the nursery rhyme "Ring Around The Rosy" relates to the black plague.': "我们可以解释出童谣《玫瑰花环》与黑死病的关系。",
    "We can hire bikes for a day to explore the town.": "我们可租用自行车一天来游览这城镇。",
    "We can invalidate that fingerprint.": "我们可以让指纹失效。",
    "We can't predict the outcome. There are too many imponderables.": "我们无法预测结果。难以逆料的情况太多了。",
    "We cannot let this moment slip away.": "我们不能让机会溜走了。",
    "We cannot satisfy demand for the product.": "我们不能满足对该产品的需求。",
    "We cantered along the beach.": "我们骑着马沿海滩慢跑。",
    "We caught the ferry at Ostend.": "我们在奥斯坦德及时赶上了渡船。",
    "We caught the last bus home.": "我们赶上了回家的末班公共汽车。",
    "We celebrate the Spring Festival with our family.": "我们和家人一起过春节。",
    "We charge only a token fee for use of the facilities.": "我们对使用这些设施只收取象征性的费用。",
    "We Chinese put a high value on family responsibility.": "我们中国人非常重视家庭责任。",
    "We choose to keep the tag.": "我们选择保留这个标签。",
    "We chose Paul Stubbs to be chairperson.": "我们选保罗•斯塔布斯当主席。",
    "We could anchor off the pier.": "我们可以在码头抛锚。",
    "We could figure out the pronoun problem.": "我们可以解决这个代词问题。",
    "We crossed a small iron bridge over a meandering stream.": "我们穿过了蜿蜒小溪上的一座小铁桥。",
    "We did a similar trip to you, but in reverse.": "我们走了和你相似的旅程，但方向相反。",
    "We dined in sumptuous surroundings.": "我们在富丽堂皇的环境中用餐。",
    "We domesticated the dog to help us with hunting.": "我们驯养狗来帮助我们打猎。",
    "We don't anticipate any major problems.": "我们预料不会发生什么大问题。",
    "We don't have enough time to finish the project.": "我们没有足够的时间完成这个项目。",
    "We don't know how the transcript leaked.": "我们不知道抄本是怎样泄露的。",
    "We eat fish, meat and beans because the nutrient in them is good for our muscles.": "我们吃鱼、肉和豆类，因为它们中的营养物质对我们的肌肉有好处。",
    "We eat Zongzi during the Dragon Boat Festival.": "我们在端午节吃粽子。",
    "We emerged into bright sunlight.": "我们来到明媚的阳光下。",
    "We encourage all members to strive for the highest standards.": "我们鼓励所有成员为达到最高标准而努力。",
    "We encourage students to participate fully in the running of the college.": "我们鼓励学生全面参与学院的运作。",
    "We ended up staying for lunch.": "我们最终还是留了下来吃午饭。",
    "We engaged the services of a famous engineer.": "我们聘了一位有名的工程师来帮忙。",
    "We enjoyed a day's fishing by the river.": "我们在河边享受了一天垂钓之乐。",
    "We enjoyed every minute of our stay.": "我们逗留期间每一分钟都过得很愉快。",
    "We entered into a solemn bond.": "我们缔结了一项严肃的协定。",
    "We examine the wording in detail before deciding on the final text.": "我们详细检查了措辞，才确定了最终文本。",
    "We expect better of you in the future.": "我们期待你将来有更好的表现。",
    "We expect the train to arrive at six.": "我们预计火车六点到达。",
    "We explored the old town on foot.": "我们步行探索了这座古镇。",
    "We face stern opposition.": "我们遇到激烈的反对。",
    "We figured the sensible thing to do was to wait.": "我们认为，明智的做法是等待。",
    "We fly between Rome and Paris twice daily.": "我们每天有两次航班穿梭于罗马和巴黎之间。",
    "We found a cool place to sit.": "我们找了一个凉快的地方坐下来。",
    "We found a large flat rock to sit on.": "我们找了一块可以坐的大而平滑的石头。",
    "We got there in good time for the opening ceremony.": "我们提早到了那儿参加开幕式。",
    "We got up at sunrise.": "我们在日出时起床。",
    "We got wet through.": "我们浑身上下都湿透了。",
    "We guarantee (an) excellent service.": "我们保证提供优质服务。",
    "We guarantee to deliver your goods within a week.": "我们保证一周内交货。",
    "We guarantee to refund your money if you're not delighted with your purchase.": "如果你对购买的商品不满意，我们保证退款。",
    "We had a blast at the party.": "我们在聚会上玩得很开心。",
    "We had a brilliant weekend.": "我们周末过得非常开心。",
    "We had a debate about online learning.": "我们就在线学习展开了一场辩论。",
    "We had a long, happy, fruitful relationship.": "我们曾有一段长久、愉快而富有成效的关系。",
    "We had food and drink in plenty.": "我们的食物和饮料十分充足。",
    "We had the pool all to ourselves.": "这个游泳池完全供我们自己使用。",
    "We had to cancel the trip because of the rain.": "因为下雨，我们只好取消行程。",
    "We had to defy them whatever the cost.": "我们必须不惜一切代价反抗他们。",
    "We have a duty to uphold the law.": "维护法律是我们的责任。",
    "We have a lovely old Victorian house.": "我们有一幢可爱的维多利亚时代的老房子。",
    "We have a reservation in the name of Grant.": "我们是以格兰特的名字预订的。",
    "We have accommodation for 500 guests.": "我们有可供500位客人住宿的房间。",
    "We have plenty more of them in the warehouse.": "我们仓库里这类东西还多得很。",
    "We have the initiative; we intend to keep it.": "我们拥有主动权；我们想要保持主动权。",
    "We have the seed of brotherhood, love, compassion, insight.": "我们有手足情谊、爱、同情和洞察力的种子。",
    "We have this massive activity sphere.": "我们有这个巨大的活动范围。",
    "We have to act to preserve the unity of this nation.": "我们必须行动起来以维护这个国家的统一。",
    "We have to learn a song about transportation.": "我们需要学习一首关于运输工具的歌。",
    "We have to train them and equip them.": "我们需要培训和装备他们。",
    "We hold a dance every year to raise money for charity.": "我们每年举行一场舞会，为慈善事业募捐。",
    "We hope everyone will contribute to the discussion.": "我们希望大家都能参与讨论。",
    "We hope it will be a commercial success.": "我们希望它会是一次商业成功。",
    "We hope to arrive around two.": "我们希望能在两点钟左右到达。",
    "We hope to slow the spread of the disease.": "我们希望能够减缓疾病的传播速度。",
    "We hoped that common sense would prevail.": "我们希望常识能占上风。",
    "We intend to appeal the verdict.": "我们打算对此裁决提出申诉。",
    "We introduce fragment identifiers for the speakers.": "我们为演讲者引入了片段标识符。",
    "We launch a big advertising campaign to promote our new toothpaste.": "我们发动了一场声势浩大的广告宣传攻势来推销我们的新型牙膏。",
    "We lead the way in space technology.": "我们在航天技术方面处于领先地位。",
    "We leapt over the stream.": "我们跳过了那条小溪。",
    "We learn a language in order to communicate.": "我们学习一种语言是为了交流。",
    "We led a poor but happy enough existence as children.": "我们儿时的生活虽然贫穷却过得很愉快。",
    "We let the bucket down by a rope.": "我们用绳子把吊桶放下去。",
    "We live in a multinational country.": "我们生活在一个多民族的国家。",
    "We looked longingly towards the hills.": "我们不胜向往地朝群山望去。",
    "We love peace, and we hate the war.": "我们热爱和平，我们厌恶战争。",
    "We love to establish a routine and stick with it.": "我们喜欢建立一种常规并坚守它。",
    "We made a commitment to keep working together.": "我们作了承诺要继续在一起工作。",
    "We made it into a beautiful home.": "我们把它变成了一个漂亮的家。",
    "We may be on the verge of a new era, when the PC will get up off the desktop and allow us to see, hear, touch and manipulate objects in places where we are not physically present.": "我们可能正接近一个新时代，届时个人电脑将脱离桌面，让我们能够在自己不在场的地方看到、听到、触摸和操作物体。",
    "We may now look forward with optimism.": "我们现在可以乐观地展望未来。",
    "We may talk of beautiful things but beauty itself is abstract.": "我们尽可谈论美的事物，但美本身却是抽象的。",
    "We measure against the goal rather than where we've come from.": "我们衡量的是目标，而不是我们的起点。",
    "We met at a bar called the Flamingo.": "我们在一家名为“火烈鸟”的酒吧相遇。",
    "We must adhere to the principle of making study serve the practical purpose.": "我们必须坚持学以致用的原则。",
    "We must attract, motivate and retain the best people.": "我们必须吸引、激励和留住最好的人才。",
    "We must do everything possible to lift the siege.": "我们必须尽一切可能解除包围。",
    "We must do more to break the barriers which segregate people with disabilities, in many cases forcing them to the margins of society.": "我们必须做更多的工作来打破隔离残疾人的障碍，在许多情况下，这些障碍迫使他们处于社会的边缘。",
    "We must get the right kind of frame to set off the picture.": "我们得找个合适的镜框把这幅画衬得更加好看。",
    "We must never undervalue freedom.": "我们决不可低估自由的价值。",
    "We must presume innocence until we have proof of guilt.": "在证实一个人有罪之前，我们必须假定其无辜。",
    "We must shift for ourselves, and yet we cannot fly!": "我们必须自己移动，可我们还不能飞！",
    "We must strengthen our unity in the face of powerful enemies.": "大敌当前， 我们必须加强团结。",
    "We must tackle the problem with sympathy and understanding.": "我们必须带着同情和谅解来处理这个问题。",
    "We mustn't allow it to bias our teaching.": "我们不允许它使我们的教学产生偏见。",
    "We need a break for cheese and chocolate.": "我们需要休息一下，吃点奶酪和巧克力。",
    "We need a new approach to solve this problem.": "我们需要用新方法来解决这个问题。",
    "We need a new strategy for the exam.": "我们需要新的应考策略。",
    "We need at least 24 hours' notice of cancellation.": "如欲取消，请至少提前24小时告知。",
    "We need more laws to stop pollution.": "我们需要制定更多法律来防止污染。",
    "We need the steps to get into the attic.": "我们得踩着梯子才能爬到阁楼上去。",
    "We need to become a more united team.": "我们要成为一支更加团结的队伍。",
    "We need to establish a legal framework for the protection of the environment.": "我们需要建立一个法律体制来保护环境。",
    "We need to evaluate how well the policy is working.": "我们需要对这一政策产生的效果作出评价。",
    "We need to get rid of the idea that we must be liked all the time in order to be worthwhile.": "我们需要摆脱那种必须一直受人爱戴才有价值的观念。",
    "We need to preserve the forest.": "我们需要保护森林。",
    "We need to promote an open exchange of ideas and information.": "我们需要促进思想和信息的公开交流。",
    "We need to take a firm line on tobacco advertising.": "我们需要对烟草广告采取强硬的态度。",
    "We need to understand that when we desperately want someone to approve of us, it's being driven by that little kid part of us that is still terrified of abandonment.": "我们需要理解，当我们迫切希望某人认可我们时，这是由我们内心那个仍然害怕被抛弃的小孩部分驱动的。",
    "We now proceed to the next item on the agenda.": "我们现在讨论议程上的下一个项目。",
    "We offer a comprehensive range of express delivery options for a small additional charge.": "我们提供全面的快递服务，只收取少量的额外费用。",
    "We offer customers a free home delivery service.": "我们为客户提供免费送货上门的服务。",
    "We offer free technical support.": "我们免费提供技术支持。",
    "We often underestimate our potentialities.": "我们常常低估自己的潜力。",
    "We only had six days of rehearsal.": "我们只有六天的排练时间。",
    "We only pay a nominal rent.": "我们只象征性地付一点租金。",
    "We ordered another bottle of champagne.": "我们又点了一瓶香槟酒。",
    "We ought to and can produce more petroleum.": "我们应该并且能够生产更多的石油。",
    "We paddled the canoe along the coast.": "我们划着独木舟沿海岸而行。",
    "We paid off our mortgage after fifteen years.": "我们历经十五年的时间还清了抵押借款。",
    "We parsed a known format of binary mem dump in Linux.": "我们在 Linux 中解析了一个已知的二进制 mem 转储格式。",
    "We passed long, hot afternoons pitching a baseball.": "我们以打棒球来消磨一个个漫长的炎热午后。",
    "We persuaded her to confess her crime.": "我们说服她坦白她的罪行。",
    "We prefer quality to quantity.": "我们要的是质量而不是数量。",
    "We promise to deliver within 48 hours.": "我们承诺在48小时内送到。",
    "We pulled off the deal.": "我们做成了这笔交易。",
    "We put up at a motel.": "我们晚间住在一家汽车旅馆。",
    "We recognize the necessity for a written agreement.": "我们认为有必要签订一份书面协议。",
    "We regard her as our younger sister.": "我们把她当做自己的妹妹。",
    "We respectfully request your guidance.": "敬祈指导。",
    "We sail at 2 p.m. tomorrow.": "我们明天下午两点起航。",
    "We sang a song together.": "我们一起唱了一首歌。",
    "We sat out the storm in a cafe.": "我们坐在一家咖啡馆里，一直等到暴风雨过去。",
    "We sell it to the cotton merchant.": "我们把它卖给棉花商人。",
    "We sell only fresh local produce.": "我们只售当地的新鲜农产品。",
    "We set sail (for France) at high tide.": "我们在涨潮时起航（前往法国）。",
    "We shall be looking for an improvement in your work this term.": "我们期待你这学期功课有进步。",
    "We shall love you whatever happens, Diana.": "黛安娜，不管发生什么事我们都会爱你的。",
    "We should adjust our aim from time to time in order to go ahead continuously.": "我们应该时不时地调整我们的目标，以便继续前进。",
    "We should be actively breaking down these existing barriers.": "我们应当积极地打破这些现存的障碍。",
    "We should be there by noon.": "我们应该最晚中午到达。",
    "We should book the tickets in advance.": "我们应该提前订票。",
    "We should dare to say no.": "我们要敢于拒绝。",
    "We should depend on ourselves.": "我们应该依靠自己。",
    "We should embrace new technology.": "我们应该积极接受新技术。",
    "We should protect the environment for future generations.": "我们应该为子孙后代保护环境。",
    "We should seize the precious chance.": "我们应该抓住这个宝贵的机会。",
    "We should value quality over quantity.": "我们应该重质量而非数量。",
    "We specialize in quality furniture.": "我们专营高档家具。",
    "We spent a blissful week together.": "我们在一起度过了极为幸福的一周。",
    "We spent a magical week in Paris.": "我们在巴黎度过了十分愉快的一周。",
    "We spent a most agreeable day together.": "我们在一起度过了非常愉快的一天。",
    "We spent months in hiding.": "我们躲藏了好几个月。",
    "We spent the whole summer in Italy that year.": "我们那一年在意大利度过了整个夏天。",
    "We spoke every night during our engagement.": "我们订婚期间每晚都交谈。",
    "We stepped down the stair.": "我们走下楼梯。",
    "We stock a wide range of cards and gift wrap.": "我们备有各种各样的贺卡和礼品包装材料。",
    "We stopped at a drive-in for a hamburger.": "我们在一家“免下车”餐馆停下来吃汉堡包。",
    "We stopped to admire the scenery.": "我们中途停下来欣赏一下风景。",
    "We strode across the snowy fields.": "我们大步流星地穿过雪封的旷野。",
    "We successfully negotiated the release of the hostages.": "我们成功地达成了释放人质的协议。",
    "We take pride in offering you the highest standards.": "我们以向您提供最高标准的服务而自豪。",
    "We take the view that it would be wrong to interfere.": "我们所持的态度是：干涉是错误的。",
    "We tend to meet up for lunch once a week.": "我们往往会每周共进一次午餐。",
    "We think he'll turn into a top-class player.": "我们认为他会成为一名一流的选手。",
    "We thought long and hard before deciding to move house.": "我们经过长久慎重的考虑之后才决定搬家。",
    "We threw a huge birthday party.": "我们举办了一次盛大的生日派对。",
    "We took time to stop and admire the view.": "我们特意停下来欣赏风景。",
    "We try to help whenever possible.": "只要有可能我们都尽量帮忙。",
    "we understand each other and believe each other!": "我们互相理解、互相信任！",
    "We urge Congress to increase farmland conservation.": "我们敦促国会加强耕地保护。",
    "We visited an ancient city with a long history.": "我们参观了一座历史悠久的古城。",
    "We visited Grandma's grave.": "我们给祖母扫了墓。",
    "We visited the ancient city of Xiangyang.": "我们参观了襄阳古城。",
    "We waded waist-deep into the muddy water.": "我们蹚进齐腰深的泥水里。",
    "We walked across the springy grass.": "我们走过松软的草地。",
    "We walked home by starlight.": "我们借着星光走回家。",
    "We wandered through the quiet streets.": "我们在安静的街道上漫步。",
    "We want the kids to have the best possible education.": "我们想让孩子们接受尽可能最好的教育。",
    "We want to build a better life.": "我们想创造更美好的生活。",
    "We want to understand how limb design determines the energy costs of walking and running.": "我们想了解肢体结构是如何决定步行和奔跑时的能量消耗。",
    "We water the flowers once a week.": "我们每周给花浇水一次。",
    "We waved them goodbye.": "我们向他们挥手告别。",
    "We went for a bicycle ride on Sunday.": "我们星期天骑自行车兜风了。",
    "We went for a cycle ride on Sunday.": "我们星期天骑自行车去兜风了。",
    "We went to visit the superintendent of police, and Armand handed Marguerite's sister's letter of attorney to him.": "我们去拜访了警长，阿尔芒把玛格丽特姐姐的委托书交给了他。",
    "We were able to keep some moderate and conservative Democrats on board.": "我们能够继续使一些温和保守的民主党议员支持我们。",
    "We were given a royal welcome.": "我们受到了盛大的欢迎。",
    "We were helped ashore by local people.": "我们被当地人救上岸。",
    "We were hungry and thirsty.": "我们又饥又渴。",
    "We were requested to assemble in the lobby.": "要求我们在大厅集合。",
    "We were rowing against the current.": "我们划船逆流而上。",
    "We whipped through customs in ten minutes.": "我们十分钟便办完了海关手续。",
    "We will be waiting for you at the Olympic Park in Beijing!": "我们会在北京奥林匹克公园等你！",
    "We will do everything to preserve peace.": "我们将竭尽全力维护和平。",
    "We will explore every avenue until we find an answer.": "我们要探索一切途径，直到找到答案为止。",
    "We will give you a call as soon as it's fixed.": "我们一修好就会给您打电话。",
    "We will never allow that to happen! No sir!": "我们决不能允许那样的事情发生！决不能！",
    "We will not yield!": "我们决不屈服！",
    "We will restore her to health but it may take time.": "我们会让她恢复健康，但这或许需要时间。",
    "We will study the report carefully before making a decision.": "我们将认真研究这份报告，然后再作决定。",
    "We will unite in fighting crime.": "我们将联手打击犯罪。",
    "We wish you every success.": "我们祝你万事如意。",
    "We won the contract in the face of stiff competition.": "面对激烈的竞争，我们赢得了这项合同。",
    "We won't charge you for delivery.": "我们送货不收费。",
    "We work on improving visual acuity.": "我们致力于提高视觉敏锐度。",
    "We would welcome your views about the survey.": "我们欢迎你们对这项调查提出意见。",
    "We wound our way southeast.": "我们向东南方向蜿蜒前行。",
    "We zoomed through the gallery.": "我们快速穿过了画廊。",
    "We, however, have the mind of Christ.": "然而，我们有基督的心。",
    "We'd fit together like puzzle pieces.": "我们会像拼图拼合在一起那样合拍。",
    "We'd like as many people as possible to attend.": "我们希望出席的人越多越好。",
    "We'd recommend you to book your flight early.": "我们建议你早点儿预订航班。",
    "We'll add the vin attribute.": "我们将添加 vin 属性。",
    "We'll do all we can to assist you.": "我们要尽量帮助你。",
    "We'll manage as best we can.": "我们将尽力处理。",
    "We'll never get finished at this rate. We'd better bash on.": "以这种速度我们永远也完成不了。我们最好加把劲。",
    "We'll never stop until we reach our goal.": "不达目的，誓不罢休。",
    "We'll repair it as quickly as possible.": "我们会尽快把它修好的。",
    "We'll take the Jeep.": "我们坐吉普车去。",
    "We're going on a picnic tomorrow.": "我们明天去野餐。",
    "We're going to be late—let's get a taxi.": "我们要迟到了—咱们坐出租车吧。",
    "We're headed towards an urban planet no matter what, but whether it becomes a heaven or a hell is up to us.": "无论如何，我们都在朝着一个城市星球迈进，但它会变成天堂还是地狱取决于我们。",
    "We're here for the mascot contest, too.": "我们也是来参加吉祥物比赛的。",
    "We're looking for people of all ages who have performed outstanding acts of bravery, kindness, or courage.": "我们正在寻找各个年龄的、曾有过无畏、善良或英勇之举的杰出人士。",
    "We're not always this busy!": "我们并不总是这么忙！",
    "We're not even living from day to day, but from one (hourly news) bulletin to the next.": "我们甚至都不是过一天算一天，而是从一则（每小时新闻）简报熬到下一则。",
    "We're over the worst of the recession.": "我们已渡过了经济衰退的最艰难时期。",
    "We've all heard the cliche before, actions speak louder than words, but it has real truth in business.": "我们都听过这句“陈词滥调”——行动胜于言语，但在商业中是有它的道理的。",
    "We've been given the nod to expand the business.": "我们得到允许扩大企业规模。",
    "We've converted from oil to gas central heating.": "我们已经把中央供热系统由燃油改成了燃气。",
    "We've got her statement on tape.": "我们已经把她的陈述录在磁带上了。",
    "We've lived here since 1994.": "自1994年以来我们一直住在这里。",
    "Wear appropriate clothes for the interview.": "面试时要穿着得体。",
    "Wegener proposed the continental drift theory.": "魏格纳提出了大陆漂移说",
    "Weigh this in your hand.": "掂掂这有多重。",
    "What are these, clown shoes?": "这些是什么？小丑鞋？",
    "What are you doing with that spade?": "你拿那把铁锹干什么？",
    "What can we infer about the author?": "我们可以推断出关于作者的什么？",
    "What children eat is fundamental to their health, growth and development.": "孩子们的饮食是他们健康、成长和发展的基础。",
    "What could be fairer than using the median income?": "有什么比使用收入中位数更公正呢？",
    "What do I want with a lame donkey?": "我要一只瘸腿的驴子干什么？",
    "What do you propose to do now?": "现在你打算做什么？",
    "What do you think of this sentence, my dear Lizzy?": "你觉得这一句怎么样，亲爱的丽兹？",
    "What does the man want to insure?": "那个男人想要给什么投保？",
    "What does the thermometer read?": "温度计的读数是多少？",
    "What does the woman imply?": "这位女士在暗示什么？",
    "What does this observer ab extra represent?": "这置身局外的观察者代表了什么？",
    "What factors are responsible for this developmental turning point?": "什么因素导致了这种发育的转折点？",
    "What follows is a brief summary of the process.": "接下来是对该过程的一个简短总结。",
    "What gauge of wire do we need?": "我们需要多大直径的金属丝？",
    "What good advice you've given me to keep healthy!": "你给我的建议真好，让我保持健康！",
    "What had seemed impossible now seemed a distinct possibility.": "过去看似不可能的事，现在显然有可能了。",
    "What have you been up to lately?": "你最近在忙什么？",
    "What I need is a sheep. Draw me a sheep.": "我需要的是一只羊。给我画一只羊。",
    "What I need is to soak in a hot tub.": "我需要的是在浴盆里泡个热水澡。",
    "What is it like to steer a ship this size?": "驾驶这样大小的船会怎么样呢？",
    "What is needed is a change from the inside, a real change in outlook and attitude.": "所需要的是来自内心深处的改变，在观点和态度上的真正改变。",
    "What is skeptical observers' opinion on ancestry testing?": "持怀疑态度的观察者们对血统检测的看法是什么？",
    "What kind of learner does the woman say she is?": "女士说她是哪种类型的学习者？",
    "What kind of plants do you prohibit?": "你们禁止的是哪种植物？",
    "What makes him a statesman?": "是什么让他成为一名政治家？",
    "What misfortune has happened?": "发生了什么不幸呢？",
    "What on earth are we fearful of?": "我们到底在害怕什么？",
    "What sets Rice apart from most engineers is his constant desire to innovate and experiment.": "赖斯与大多数工程师不同之处在于他不断地渴望创新和实验。",
    "What strikes the eye and the touch most immediately and most powerfully with Roman pottery is its consistent high quality.": "罗马陶器最直接、最有力的特点是它一贯的高品质。",
    "What sweet flowers they are!": "多么可爱的花啊！",
    "What they can do is wrestle with the fundamental questions that govern the fate of any enterprise.": "他们所能做的就是全力解决支配任何一家企业命运的基本问题。",
    "What this room needs is a lick of paint.": "这房间所需要的是刷点儿涂料。",
    "What would you like to drink?": "你想喝点什么？",
    "What you wear speaks volumes about you.": "你的穿戴能充分表明你的方方面面。",
    "What's on your agenda for tomorrow?": "你明天日程有什么安排？",
    "What's the area of Canada in square kilometer?": "加拿大的面积有多少平方公里？",
    "What's the matter, darling?": "怎么啦，亲爱的？",
    "What's the secret of your success?": "你成功的秘诀是什么？",
    "What's your definition of happiness?": "你对幸福的定义是什么？",
    "What's your favorite color?": "你最喜欢的颜色是什么？",
    "What's your favourite colour?": "你最喜欢的颜色是什么？",
    "What's your favourite sport?": "你最喜欢哪一项体育运动？",
    "Whatever you decide, it's okay by me.": "无论你怎么决定对我来说都行。",
    "Wheat was in surplus that year.": "那一年小麦过剩。",
    "When a pharmaceutical company has a new drug, it applies to Health Canada for a licence to sell it.": "当一家制药公司有一种新药时，它会向加拿大卫生部申请销售许可证。",
    "When breaking in an engine, you should refrain from high speeds for the first thousand miles.": "磨合发动机时,你应当避免在最初的1千英里高速行驶。",
    "When children enter the equation , further tensions may arise within a marriage.": "有了孩子以后，婚姻中可能出现新的矛盾。",
    "When did you first miss the necklace?": "你最早发觉项链不见了是什么时候？",
    "When facing difficulties, don't lose heart.": "面对困难时，不要丧失信心。",
    "When he heard these words, Scot felt his inner doubts melt away.": "听到这些话，斯科特觉得内心的疑虑消失了。",
    "When he saw the police arrive, he bolted down an alley.": "他看见警察来了，便从小巷逃走了。",
    "When heated, ice can turn into water.": "加热时，冰可以变成水。",
    "When I gave my son a cookie, he was happy.": "当我给了我儿子一个饼干时，他心花怒放。",
    "When I give the signal , run!": "我一发信号，你就跑！",
    "When it's windy, I fly a kite.": "当天刮风的时候，我放风筝。",
    "When she told them what she intended they readily consented.": "她告诉他们她的打算时，他们欣然同意。",
    "When teachers assign homework, students usually feel an obligation to do it.": "老师布置家庭作业时，学生们通常感觉做作业是一种义务。",
    "When the tree falls，the monkeys scatter.": "“树倒猴狲散。”",
    "When two viruses invade the same cell, they both begin to copy themselves.": "当两种病毒侵入同一个细胞时，它们两个都开始自我复制。",
    "When water levels rise, flooding results.": "水位上升，就会发生洪水。",
    "When we are not growing, learning and seeking improvements in our lives, we tend to stagnate, accepting what it is and stop believing we can be better.": "当我们在生活中不成长、不学习、不追求进步时，我们往往会停滞不前，接受现状，不再相信自己可以变得更好。",
    "When we exhale we expel air from our lungs.": "当我们呼气的时候，肺将空气排出体外。",
    "When we finish, ISS will be a premier, world-class laboratory in low Earth orbit.": "当我们完成时，国际空间站将成为近地轨道上一流的世界级实验室。",
    "When winter arrives, my fingers split and bleed in the cold air.": "在寒冷的冬天，我的手指会裂开流血。",
    "When you buy foods you have certain statutory rights.": "在购买食物时，你有一定的法定权利。",
    "When you decline a request, you are saving your future time.": "当你拒绝一个请求时，你就是在节省未来的时间。",
    "Where did the innovation originate?": "这些创新来源于哪里呢？",
    "Where do you reside now?": "你现在定居在哪里？",
    "Where is your battalion commanding post?": "营指挥部在什么地方？",
    "Where's the exit?": "出口在哪儿？",
    "Whew—and I thought it was serious!": "嚯，我原以为它有多么严重呢！",
    "While improving material well-being, we should also enrich our spiritual life.": "我们在改善物质生活的同时，也要充实精神生活。",
    "While they may not be as dynamic as an iPad, textbooks are not passive or lifeless.": "虽然教科书可能不像 iPad 那样是动态的，但它们也不是被动的或毫无生气的。",
    "Who can deny the justice of their cause?": "谁能否认他们的追求是合理的呢？",
    "Who has she designated (as) her deputy?": "她委任了谁为她的副手？",
    "Who owns the copyright on this song?": "谁拥有这首歌曲的版权？",
    "Who will be the next mayor?": "谁将是下一任市长呢？",
    "Who's his main squeeze ?": "他最要好的女朋友是谁？",
    "Whom do the police suspect?": "警方怀疑谁？",
    "Whoops, that was a mistake.": "哎呀，出了个小错误。",
    "Why do you dislike him so much?": "你为什么那么讨厌他呢？",
    "Why do you never dot your i's?": "你为什么从不在字母i上加点呢？",
    "Why don't you come and see me sometime.": "你何不在某个时间来看看我？",
    "Why must she interrupt?": "她为什么偏要打断呢？",
    "Why not listen to your feelings?": "为何不倾听你自己的感受？",
    'Why not start a "hello" today?': "为什么不从今天开始说“你好”呢？",
    "Why not take the underground to the university?": "为什么不乘地铁去大学呢？",
    "Why, it's easy—a child could do it!": "嗨，这容易得很，连小孩子都干得了！",
    "Wilbur is both bold and friendly.": "威尔伯既大胆又友好。",
    "Will they unite behind the new leader?": "他们会团结支持新领导人吗？",
    "Will you be my shadow?": "你愿意做我的影子吗？",
    "Will you meet me at the airport?": "你到机场接我好吗？",
    "Will you pour the coffee?": "你来倒咖啡好吗？",
    "Will you sing us a song?": "你给我们唱支歌好吗？",
    "Will you stay for supper?": "你留下来吃晚饭好吗？",
    "William Morris was one of the early prophets of socialism.": "威廉•莫里斯是社会主义的早期传播者之一。",
    "William was angered and embarrassed by his oversight.": "威廉对自己的疏忽感到恼火和尴尬。",
    "Windmills are a characteristic feature of the Mallorcan landscape.": "风车是马略卡岛风光的一个典型的特色。",
    "Wine vinegar tenderizes meat.": "酒醋能让肉变得软嫩。",
    "Winning the match was just reward for the effort the team had made.": "赢得比赛的胜利是全队付出努力应得的回报。",
    "Winter is snowy and very cold.": "冬天会下雪，天气很冷。",
    "Wintry weather continues to sweep across Colorado.": "寒冬气候继续席卷科罗拉多州。",
    "Wisdom and knowledge shall be the stability of the times.": "智慧和知识将是未来时代的稳定之基。",
    "With a bit of luck , we'll finish on time.": "如果我们运气好，就能够准时完成。",
    "With age comes wisdom.": "智慧随年龄增长而积累。",
    "With no natural predators on the island, the herd increased rapidly.": "由于岛上没有天然食肉动物，牧群的数量迅速增加。",
    "With that mindset change come some serious money consequences.": "这种思维模式的转变会带来一些严重的财务后果。",
    "With the temperature rising, polar ice will melt at a faster rate.": "随着温度的上升，极地的冰会以更快的速度融化。",
    "Women excel at certain tasks, men at others.": "女性擅长某些任务，男性擅长其他任务。",
    "Women have become more assertive in the past decade.": "妇女在过去十年已变得更坚定自信。",
    "Women there presented her with a gram of radium for her campaign.": "那里的妇女为了支持她的活动赠送给她一克镭。",
    "Women who eat plenty of fresh vegetables are far less likely to suffer anxiety or depression.": "吃大量新鲜蔬菜的女人患焦虑症或抑郁症的几率要少得多。",
    "Women's groups denounced sexual discrimination.": "妇女组织谴责性别歧视。",
    "Woollen fabrics shrink in the wash.": "毛织物一洗就缩水。",
    "Words cannot express how grateful I am.": "言语无法表达我的感激之情。",
    'Words like "acid", "gravity", "electricity" and "pendulum" had to be invented just to stop their meetings turning into an endless game of charades.': "像“酸”，“重力”，“电”和“钟摆”这些词不得不被发明出来，只是为了防止他们的会议变成一场无止尽的字谜游戏。",
    "Work quietly on your own and you will forge ahead.": "自己安静工作，你会稳步前进的。",
    "Work should be an element of your life.": "工作应当是你生活的一种元素。",
    "Work songs broke the silence of the forest.": "一阵阵号子声， 打破了森林的寂静。",
    "Work while you work, and rest while you rest.": "工作的时候工作，休息的时候休息。",
    "Workers aren't giving up, either.": "工人们也不会就此放弃。",
    "Working in a particular abstraction every day causes it to seep gradually into your brain, influencing the way you solve problems.": "每天都与特定的抽象概念打交道，会导致它逐渐渗透到您的脑中，影响您解决问题的方法。",
    "Working-class parents, meanwhile, believe their children will naturally thrive, and give them far greater independence and time for free play.": "与此同时，工薪阶层的父母相信他们的孩子会自然而然地茁壮成长，给予他们更多的独立性和自由玩耍的时间。",
    "World looks to expand modern energy access to the billion or so people without it, while also cutting back on fuels that warm the planet.": "世界希望将现代能源的使用范围扩大到十亿左右没有能源的人，同时也要减少使地球变暖的燃料。",
    "Worldwide, livestock provides a livelihood for 1 billion people.": "全球约有10亿人依靠畜牧业维持生计。",
    "Would you like a drink, dear?": "喝点什么吗，亲爱的？",
    "Would you like tea or coffee?": "你喝茶还是喝咖啡？",
    "Would you like to be a fireman?": "你愿意成为一名消防队员吗？",
    "Would you like to stay and have dinner?": "你愿意留下来吃晚餐吗？",
    "Would you pack your backpack, please?": "请你收拾一下背包好吗？",
    "Would you repeat that please, ma'am?": "女士，请您重复一遍好吗？",
    "Wouldn't you appreciate positive feedback if you were a professor?": "如果你是教授，难道不会喜欢正面的反馈吗？",
    "Wow! That's totally awesome!": "哇！真是棒极了！",
    "Yan, 42, has become a leading biology researcher at Princeton.": "现年42岁的严已经成为了普林斯顿大学的一名顶尖生物学研究员。",
    "Yesterday he went off to buy himself a brand-new car.": "昨天他去给自己买了一辆崭新的车。",
    "You alone should determine what is right for you.": "只有你应该决定什么对你是合适的。",
    "You always twist everything I say.": "你总是歪曲我说的每一句话。",
    "You are a marvel.": "你是一个奇迹。",
    "You are free to come and go as you please.": "你来去自由。",
    "You both have to work hard at marriage.": "婚姻需要你们双方共同努力。",
    "You can adjust the seat to make yourself comfortable.": "你可以把座椅调到舒服的位置。",
    "You can all come? Excellent!": "你们都能来？太好了！",
    "You can choose any book you like.": "你可以选任何一本你喜欢的书。",
    "You can destroy my house without destroying me.": "你可以摧毁我的房屋，但无法摧毁我本人。",
    "You can do this by selecting only roles that interest you, as a practitioner.": "作为一名从业者，您可以通过只选择那些您感兴趣的角色来进行操作。",
    "You can even knit yourself into the wedding party.": "你甚至可以把自己也编织进这个婚宴中去。",
    "You can get to the beach easily from the centre of town by tram.": "你可以很容易地在市中心坐有轨电车到达海滩。",
    "You can have a burger, but you can't have fries as well.": "你可以吃汉堡包，但不可以同时又吃炸薯条。",
    "You can immerse yourself in it and absorb it.": "你可以使自己沉浸其中并消化吸收。",
    "You can leave a message with reception.": "你可以在接待处留个口信。",
    "You can make a claim on your insurance policy.": "你可按保险单索赔。",
    "You can obtain knowledge through practice.": "你可以从实践经验中获得知识。",
    "You can of course help by giving them a donation directly.": "你当然可以通过直接给他们一笔捐赠来帮助他们。",
    "You can squat rather than kneel to lift an object from the floor.": "你可以蹲着而不是跪着把一个物体从地板上抬起来。",
    "You can think of it as a worksheet with live data as input.": "您可以将其看作是使用实时数据作为输入的工作表。",
    "You can upload or download it.": "您可以上传、下载它。",
    "You can't legislate against bad luck!": "你无法用立法手段来阻止噩运！",
    "You cannot grow crops on exhausted land.": "地力耗尽的土地上种不了庄稼。",
    "You could back off to see the state, the country, the continent, even the globe itself.": "你可以退一步去看看这个州、这个国家、这个大陆，甚至这个地球本身。",
    "You could never eliminate risk, but preparation and training could attenuate it.": "风险不可能完全消除，但可以通过防范和培训来降低。",
    "You deserve a rest after all that hard work.": "辛苦劳累那么久，你该休息一下了。",
    "You deserve a rest after all that work.": "干了这么多活，你该歇一歇了。",
    "You did well to sell when the price was high.": "你在价钱高的时候出售，真明智。",
    "You didn't do badly on the exam, but I agree it did not reflect your potential.": "你的考试成绩不差，但我认为这没能反映出你的潜力。",
    "You don't conquer Mt. Qomolangma.": "你不能征服珠穆朗玛峰。",
    "You don't have to translate every single word.": "你不必字字都翻译。",
    "You don't want to boast and brag.": "你不想吹嘘或者炫耀。",
    "You draw beautifully.": "你的画画得真好。",
    "You forgot your noodle cart.": "你忘记了卖面条的小推车。",
    "You get a good meal for a reasonable price.": "你能以公道的价格好好地吃一顿。",
    "You grind the onion and the raw cranberries together.": "你把洋葱和新鲜越橘一起磨碎。",
    "You have given me hope that I can follow my heart.": "你给了我希望，让我可以追随自己的内心。",
    "You have leftover salad.": "你有吃剩的沙拉。",
    "You have my undivided attention.": "我全部的注意力都在你身上。",
    "You have no grounds for complaint.": "你没有理由抱怨。",
    "You have to persevere.": "你不得不坚持。",
    "You have to wake up now, baby.": "你现在得醒了，宝贝儿。",
    "You just press the button and, hey presto, a perfect cup of coffee!": "只要按下按钮，嘿，马上就出来一杯上好的咖啡！",
    "You know I'll always be there for you.": "你知道我将永远在你左右。",
    "You know, I am still not too clear about the hydrologic cycle, the transfer of water back and forth between the earth and the atmosphere.": "你知道，我仍然不是很清楚水文循环，也就是水在地球和大气之间的来回转移。",
    "You look absolutely stunning!": "你看上去漂亮极了。",
    "You look so pretty in that dress!": "你穿那件连衣裙真漂亮！",
    "You made the right decision.": "你的决定是正确的。",
    "You may chalk it on the wall.": "你可以用粉笔把它记在墙上。",
    "You may have a circle of friends who provide constant good humor, help and companionship.": "你可能会有一群朋友，他们幽默感十足，还会源源不断地给你带来帮助和陪伴。",
    "You may refer to your notes if you want.": "如果需要，可以查阅笔记。",
    "You might feel as if you were in a fairy tale.": "你可能会觉得自己仿佛置身于童话故事中。",
    "You must persist.": "你必须坚持。",
    "You must place these events in their historical context.": "必须把这些事件同它们的历史环境联系起来看。",
    "You need 3 balls of any 4-ply knitting wool.": "你需要任意3团4股羊毛编织线。",
    "You need a password to log on.": "登录需要密码。",
    "You need an up-to-date Web browser.": "你需要一个最新的网络浏览器。",
    "You need to build your self-esteem.": "你需要树立自尊心。",
    "You need to enrol before the end of August.": "你必须在八月底前注册。",
    "You need to insert a phrase.": "你需要插入一个短语。",
    "You need to systematize your approach to problem solving.": "你需要用有条理的方法解决问题。",
    "You often use the possessive adjective.": "你通常使用所有格形容词。",
    "You ought to meet her—she's a hoot!": "你应该见见她—她笑料十足！",
    "You owe me a favour!": "你还欠我个人情哪！",
    "You pick a general direction and implement like hell.": "你选择一个总方向，然后拼命执行。",
    "You push and I'll pull.": "你推，我拉。",
    "You risk incurring bank charges if you exceed your overdraft limit.": "如果超出了透支限额，就有被银行加收费用的风险。",
    "You seem to have got yourself into a spot of bother.": "你似乎让自己遇上了点麻烦。",
    "You should apologize to him for being late.": "你应该为迟到向他道歉。",
    "You should be open to new ideas and actively seek them out.": "你应该乐于接受并主动寻求新思想。",
    "You should consider other people before you act.": "你在行动之前应当考虑到别人。",
    "You should consider your parents' advice.": "你应该考虑父母的建议。",
    "You should grab this chance.": "你应该抓住这次机会。",
    "You should not identify wealth with happiness.": "你不应该认为财富就等于幸福。",
    "You should pick up a bucket and a mop to clean the house.": "你应该拿一个水桶和一个拖把去打扫房间。",
    "You should take after your sister, who is a diligent student.": "你应该学学你的姐姐，她是个勤奋的学生。",
    "You should turn off the lights when leaving the lab.": "你离开实验室的时候应该关灯。",
    "You shouldn't ignore the teacher's advice.": "你不该忽视老师的建议。",
    "You throw a pebble in a pool and it ripples.": "你把卵石扔进水池里，水面就泛起涟漪。",
    "You want a husband who is solid and stable, someone who will devote himself to you.": "你需要一个可靠而稳重的丈夫，一个全心全意为你的人。",
    "You wash the dishes and I'll dry.": "你洗盘子，我来擦干。",
    "You will achieve more and go farther.": "你们将会走的更远、取得更大的成就。",
    "You will be liable for any damage caused.": "你必须对造成的任何损失负赔偿责任。",
    "You will first need to acquaint yourself with the filing system.": "你首先需要熟悉文件归档方法。",
    "You will gain a lot from reading this book.": "读这本书会让你受益匪浅。",
    "You will need to have a routine biannual examination.": "你需要做一年两次的常规检查。",
    "You will not succeed unless you work hard.": "除非你努力工作，否则你不会成功。",
    "You wouldn't measure the dimension of a human hair with a yardstick.": "你不会用标尺来测量人头发的尺寸。",
    "You'll fry on the beach if you're not careful.": "若在海滩上不小心会被太阳灼伤的。",
    "You'll need to update your card details directly on our website.": "您需要直接在我们的网站上更新您的银行卡信息。",
    "You'll soon begin to reap the benefits of being fitter.": "你很快就会获得身体更健康带来的好处。",
    "You're a brave soul.": "你真勇敢。",
    "You're as tall as your father.": "你和你父亲一样高。",
    "You're both coming? Splendid!": "你们俩都要来？太好了！",
    "You're dead right!": "你完全正确！",
    "You're in a strong position to negotiate a deal.": "你们很有希望通过谈判达成协议。",
    "You're looking more like your usual self.": "你现在看上去更像你平常的样子了。",
    "You're not good enough yet!": "你小子还不够格！",
    "You're right to be cautious.": "你谨慎是应当的。",
    "You're talking nonsense !": "你在胡说八道！",
    "You're too modest!": "你太谦虚了！",
    "You've fractured a rib, maybe more than one.": "你断了一根肋骨，也许不止一根。",
    "You've had your hair cut!": "你理发了！",
    "You've worn a hole in your sock.": "你的袜子磨出了个洞。",
    "Young people are very environmentally aware.": "年轻人的环保意识很强。",
    "Your account and hers do not correspond.": "你说的情况与她说的不相符。",
    "Your advice was a big help.": "你的建议很有帮助。",
    "Your aim should be to distract yourself.": "你的目标应该是分散注意力。",
    "Your answer is exactly right.": "你的回答完全正确。",
    "Your core identity is what makes you unique.": "你的核心身份成就了你的独一无二。",
    "Your coworkers are more likely to agree with you when they succeed alongside you.": "当你的同事与你一起成功时，他们更有可能同意你。",
    "Your editorial blithely ignores the hard facts.": "你们的社论轻率地忽略了铁的事实。",
    "Your effort will pay off in the end.": "你的努力最终会有回报。",
    "Your enthusiasm for running may soon fade away. However, only with persistence can you have a stronger body.": "你对跑步的热情可能会逐渐消失，然而，只有坚持锻炼才能让身体更强壮。",
    "Your first apartment is a milestone in your life, and you should celebrate it.": "你的第一套公寓是你人生中的一个里程碑，你应该庆祝一下。",
    "Your hand craft is very good!": "您手艺非常好！",
    "Your intake of alcohol should not exceed two units per day.": "你每天酒精摄入量不能超过两个单位。",
    "Your letter was very welcome.": "很高兴收到你的信。",
    "Your license is no longer valid.": "你的执照失效了。",
    "Your pronunciation is excellent.": "你的发音好极了。",
    "Your proposal is being actively considered.": "你的提议正得到认真考虑。",
    "Your room is a mess today!": "你今天的房间太乱啦！",
    "Your statement is misleading.": "你的表述可能引起误解。",
    "Your trip must have been fun!": "你这次旅行一定很开心吧！",
    "Your work has shown a significant improvement.": "你的工作有了显著改进。",
    "Zheng He was a Ming dynasty explorer that we Chinese people are proud of.": "郑和是我们中国人引以为傲的明朝探险家。"
  };

  // src/store.js
  function exampleZh(word) {
    const en = String(word.example || "").trim();
    if (!en) return "";
    const custom = String(word.exampleZh || "").trim();
    return custom || (Object.hasOwn(example_zh_default, en) ? example_zh_default[en] : "");
  }
  var STORAGE_KEY = "wordReciter.v1";
  var BACKUP_APP = "word-reciter";
  var BACKUP_VERSION = 1;
  var DECK_SHARE_FORMAT = "word-reciter-deck";
  var DECK_SHARE_VERSION = 1;
  var idCounter = 0;
  function uid(prefix = "id") {
    idCounter += 1;
    return `${prefix}_${Date.now().toString(36)}_${idCounter.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  }
  function defaultSettings() {
    return {
      dailyNew: 20,
      dailyNewUnlimited: false,
      dailyReview: 80,
      dailyReviewUnlimited: false,
      groupSize: 10,
      activeDeckId: null,
      reminderTime: "20:00",
      reminderOn: true,
      theme: "light",
      onboarded: false,
      synonymsVersion: 2
    };
  }
  function defaultStats() {
    return { totalAnswered: 0, streakDays: 0, lastStudyDate: null };
  }
  function createDefaultState() {
    return {
      app: BACKUP_APP,
      version: BACKUP_VERSION,
      decks: [],
      words: [],
      progress: {},
      settings: defaultSettings(),
      stats: defaultStats(),
      today: null,
      otherDays: []
    };
  }
  function activeDeck(state2) {
    return state2.decks.find((d) => d.id === state2.settings.activeDeckId) || null;
  }
  function seedSampleDeck(state2, sample) {
    if (state2.decks.length || !sample || !Array.isArray(sample.words)) return null;
    const now = Date.now();
    const deck = { id: "deck_sample", name: sample.name || "示例词库", createdAt: now };
    state2.decks.push(deck);
    for (const w of sample.words) {
      state2.words.push({
        id: uid("w"),
        deckId: deck.id,
        word: String(w.word || "").trim(),
        phonetic: String(w.phonetic || "").trim(),
        meaning: String(w.meaning || "").trim(),
        example: String(w.example || "").trim(),
        ...w.exampleZh ? { exampleZh: String(w.exampleZh).trim() } : {},
        forms: String(w.forms || "").trim(),
        synonyms: String(w.synonyms || "").trim(),
        starred: false,
        createdAt: now
      });
    }
    state2.settings.activeDeckId = deck.id;
    return deck;
  }
  function syncSampleDeck(state2, sample) {
    if (!state2 || !sample || !Array.isArray(sample.words)) return 0;
    const deck = state2.decks.find((d) => d.id === "deck_sample");
    if (!deck) return 0;
    const existing = new Map(
      state2.words.filter((w) => w.deckId === deck.id).map((w) => [String(w.word || "").trim().toLowerCase(), w])
    );
    const now = Date.now();
    let added = 0;
    for (const w of sample.words) {
      const word = String(w.word || "").trim();
      if (!word) continue;
      const key = word.toLowerCase();
      const cur = existing.get(key);
      if (cur) {
        if (!cur.forms && w.forms) cur.forms = String(w.forms).trim();
        if (!cur.synonyms && w.synonyms) cur.synonyms = String(w.synonyms).trim();
        continue;
      }
      const entry = {
        id: uid("w"),
        deckId: deck.id,
        word,
        phonetic: String(w.phonetic || "").trim(),
        meaning: String(w.meaning || "").trim(),
        example: String(w.example || "").trim(),
        ...w.exampleZh ? { exampleZh: String(w.exampleZh).trim() } : {},
        forms: String(w.forms || "").trim(),
        synonyms: String(w.synonyms || "").trim(),
        starred: false,
        createdAt: now
      };
      existing.set(key, entry);
      state2.words.push(entry);
      added += 1;
    }
    return added;
  }
  function createDeck(state2, name) {
    const clean = String(name || "").trim() || `新词库 ${state2.decks.length + 1}`;
    const deck = { id: uid("deck"), name: clean, createdAt: Date.now() };
    state2.decks.push(deck);
    if (!state2.settings.activeDeckId) state2.settings.activeDeckId = deck.id;
    return deck;
  }
  function findWordByText(state2, deckId, word) {
    const key = String(word || "").trim().toLowerCase();
    return state2.words.find((w) => w.deckId === deckId && w.word.trim().toLowerCase() === key) || null;
  }
  function addWord(state2, deckId, fields) {
    const word = {
      id: uid("w"),
      deckId,
      word: String(fields.word || "").trim(),
      phonetic: String(fields.phonetic || "").trim(),
      meaning: String(fields.meaning || "").trim(),
      example: String(fields.example || "").trim(),
      exampleZh: String(fields.exampleZh || "").trim(),
      forms: String(fields.forms || "").trim(),
      synonyms: String(fields.synonyms || "").trim(),
      starred: !!fields.starred,
      createdAt: Date.now()
    };
    if (!word.word) return { ok: false, error: "单词不能为空" };
    state2.words.push(word);
    return { ok: true, word };
  }
  function updateWord(state2, wordId, patch) {
    const w = state2.words.find((x) => x.id === wordId);
    if (!w) return null;
    if (patch.example != null && String(patch.example).trim() !== w.example && (patch.exampleZh == null || patch.exampleZh.trim() === exampleZh(w))) {
      patch = { ...patch, exampleZh: "" };
    }
    for (const k of ["word", "phonetic", "meaning", "example", "exampleZh", "forms", "synonyms"]) {
      if (patch[k] != null) w[k] = String(patch[k]).trim();
    }
    if (patch.starred != null) w.starred = !!patch.starred;
    return w;
  }
  function deleteWord(state2, wordId) {
    state2.words = state2.words.filter((w) => w.id !== wordId);
    delete state2.progress[wordId];
    if (state2.today) {
      if (state2.today.drill) {
        state2.today.drill.ids = state2.today.drill.ids.filter((id) => id !== wordId);
        if (!state2.today.drill.ids.length) state2.today.drill = null;
      }
      state2.today.queue = state2.today.queue.filter((it) => it.wordId !== wordId);
      state2.today.studied = state2.today.studied.filter((id) => id !== wordId);
    }
  }
  function deleteDeck(state2, deckId) {
    const removed = new Set(state2.words.filter((w) => w.deckId === deckId).map((w) => w.id));
    state2.decks = state2.decks.filter((d) => d.id !== deckId);
    state2.words = state2.words.filter((w) => w.deckId !== deckId);
    for (const id of removed) delete state2.progress[id];
    if (state2.today) {
      state2.otherDays = (state2.otherDays || []).filter((day) => day.deckId !== deckId);
      state2.today.queue = state2.today.queue.filter((it) => !removed.has(it.wordId));
      state2.today.studied = state2.today.studied.filter((id) => !removed.has(id));
    }
    if (state2.today?.deckId === deckId) state2.today = null;
    if (state2.settings.activeDeckId === deckId || !state2.decks.some((d) => d.id === state2.settings.activeDeckId)) {
      state2.settings.activeDeckId = state2.decks[0]?.id || null;
    }
  }
  function renameDeck(state2, deckId, name) {
    const d = state2.decks.find((x) => x.id === deckId);
    if (d) d.name = String(name || "").trim() || d.name;
    return d;
  }
  function importDeck(state2, name, words) {
    const deck = createDeck(state2, name);
    const seen = /* @__PURE__ */ new Set();
    let added = 0;
    let skipped = 0;
    for (const w of words) {
      const key = String(w.word || "").trim().toLowerCase();
      if (!key) continue;
      if (seen.has(key)) {
        skipped += 1;
        continue;
      }
      seen.add(key);
      state2.words.push({
        id: uid("w"),
        deckId: deck.id,
        word: String(w.word || "").trim(),
        phonetic: String(w.phonetic || "").trim(),
        meaning: String(w.meaning || "").trim(),
        example: String(w.example || "").trim(),
        ...w.exampleZh ? { exampleZh: String(w.exampleZh).trim() } : {},
        forms: String(w.forms || "").trim(),
        synonyms: String(w.synonyms || "").trim(),
        starred: !!w.starred,
        createdAt: Date.now()
      });
      added += 1;
    }
    state2.settings.activeDeckId = deck.id;
    return { deck, added, skipped };
  }
  function buildDeckExport(state2, deckId, now = Date.now()) {
    const deck = state2.decks.find((d) => d.id === deckId);
    if (!deck) throw new Error("词库不存在");
    const words = state2.words.filter((w) => w.deckId === deckId).map((w) => ({
      word: String(w.word || "").trim(),
      phonetic: String(w.phonetic || "").trim(),
      meaning: String(w.meaning || "").trim(),
      example: String(w.example || "").trim(),
      ...exampleZh(w) ? { exampleZh: exampleZh(w) } : {},
      forms: String(w.forms || "").trim(),
      synonyms: String(w.synonyms || "").trim()
    })).filter((w) => w.word);
    return {
      format: DECK_SHARE_FORMAT,
      version: DECK_SHARE_VERSION,
      name: deck.name,
      exportedAt: new Date(now).toISOString(),
      wordCount: words.length,
      words
    };
  }
  function exportDeckText(state2, deckId, now = Date.now()) {
    return JSON.stringify(buildDeckExport(state2, deckId, now), null, 2);
  }
  function isDeckShareObject(obj) {
    return !!(obj && typeof obj === "object" && obj.format === DECK_SHARE_FORMAT && Array.isArray(obj.words));
  }
  function normalizeRecall(r) {
    if (!r || typeof r.date !== "string" || typeof r.correct !== "boolean" || ![r.hits, r.attempts, r.forgotten].every((n) => Number.isSafeInteger(n) && n >= 0) || r.attempts < 1 || r.hits + r.forgotten > r.attempts) return {};
    const recall = { date: r.date, correct: r.correct, hits: r.hits, attempts: r.attempts, forgotten: r.forgotten };
    for (const kind of ["new", "review"]) {
      const counts = r[kind];
      if (!counts || !Number.isSafeInteger(counts.attempts) || !Number.isSafeInteger(counts.hits) || counts.hits < 0 || counts.attempts < counts.hits || counts.attempts > r.attempts) continue;
      recall[kind] = { attempts: counts.attempts, hits: counts.hits };
      if (r.kind === kind) recall.kind = kind;
    }
    return { recall };
  }
  function normalizeProgress(p) {
    const base = newProgress();
    if (!p || typeof p !== "object") return base;
    const ease = Number.isFinite(p.ease) ? Math.min(2.9, Math.max(1.3, p.ease)) : EASE_DEFAULT;
    return {
      ...normalizeRecall(p.recall),
      due: typeof p.due === "number" ? p.due : null,
      interval: Number.isFinite(p.interval) ? Math.max(0, p.interval) : 0,
      ease,
      reps: Number.isFinite(p.reps) ? p.reps : 0,
      lapses: Number.isFinite(p.lapses) ? p.lapses : 0,
      lastReviewAt: typeof p.lastReviewAt === "number" ? p.lastReviewAt : null,
      graduated: !!p.graduated,
      answered: Number.isFinite(p.answered) ? p.answered : 0,
      // 旧存档没有 easy 字段：只有“太简单”会提高 ease，因此用 ease > 默认值 回填标记
      easy: typeof p.easy === "boolean" ? p.easy : ease > EASE_DEFAULT + 1e-4
    };
  }
  function normalizeState(raw) {
    const state2 = createDefaultState();
    if (!raw || typeof raw !== "object") return state2;
    const decks = Array.isArray(raw.decks) ? raw.decks : [];
    const words = Array.isArray(raw.words) ? raw.words : [];
    state2.decks = decks.filter((d) => d && typeof d === "object").map((d, i) => ({
      id: String(d.id || `deck_${i}`),
      name: String(d.name || `词库 ${i + 1}`).trim() || `词库 ${i + 1}`,
      createdAt: Number.isFinite(d.createdAt) ? d.createdAt : Date.now()
    }));
    const deckIds = new Set(state2.decks.map((d) => d.id));
    state2.words = words.filter((w) => w && typeof w === "object" && w.word && deckIds.has(String(w.deckId))).map((w, i) => ({
      id: String(w.id || `w_${i}`),
      deckId: String(w.deckId),
      word: String(w.word).trim(),
      phonetic: String(w.phonetic || "").trim(),
      meaning: String(w.meaning || "").trim(),
      example: String(w.example || "").trim(),
      ...w.exampleZh ? { exampleZh: String(w.exampleZh).trim() } : {},
      forms: String(w.forms || "").trim(),
      synonyms: String(w.synonyms || "").trim(),
      starred: !!w.starred,
      createdAt: Number.isFinite(w.createdAt) ? w.createdAt : Date.now()
    }));
    const wordIds = new Set(state2.words.map((w) => w.id));
    const progress = {};
    if (raw.progress && typeof raw.progress === "object") {
      for (const [id, p] of Object.entries(raw.progress)) {
        if (wordIds.has(id)) progress[id] = normalizeProgress(p);
      }
    }
    state2.progress = progress;
    const now = Date.now();
    for (const p of Object.values(progress)) {
      if (!p.graduated) continue;
      p.graduated = false;
      if (p.due == null) {
        p.due = startOfDay(now);
      }
    }
    const s2 = raw.settings && typeof raw.settings === "object" ? raw.settings : {};
    const synVer = Number.isFinite(Number(s2.synonymsVersion)) ? Number(s2.synonymsVersion) : 0;
    if (synVer < 2) {
      for (const w of state2.words) {
        if (w.deckId !== "deck_sample") w.synonyms = "";
      }
    }
    const normLimit = (v, def) => {
      if (v == null || String(v).trim() === "") return def;
      const n = Number(v);
      return Number.isFinite(n) && n >= 0 ? Math.floor(n) : def;
    };
    const validTime = (v) => {
      const m = /^(\d{2}):(\d{2})$/.exec(String(v || ""));
      return !!m && Number(m[1]) <= 23 && Number(m[2]) <= 59;
    };
    state2.settings = {
      ...defaultSettings(),
      dailyNew: normLimit(s2.dailyNew, 20),
      dailyNewUnlimited: !!s2.dailyNewUnlimited,
      dailyReview: normLimit(s2.dailyReview, 80),
      dailyReviewUnlimited: !!s2.dailyReviewUnlimited,
      groupSize: Math.min(100, Math.max(1, normLimit(s2.groupSize, 10) || 10)),
      activeDeckId: deckIds.has(s2.activeDeckId) ? s2.activeDeckId : state2.decks[0]?.id || null,
      reminderTime: validTime(s2.reminderTime) ? s2.reminderTime : "20:00",
      reminderOn: s2.reminderOn !== false,
      theme: s2.theme === "dark" || s2.theme === "system" || s2.theme === "light" ? s2.theme : "light",
      onboarded: !!s2.onboarded,
      synonymsVersion: 2
    };
    const st = raw.stats && typeof raw.stats === "object" ? raw.stats : {};
    state2.stats = {
      totalAnswered: Number.isFinite(st.totalAnswered) ? Math.max(0, st.totalAnswered) : 0,
      streakDays: Number.isFinite(st.streakDays) ? Math.max(0, st.streakDays) : 0,
      lastStudyDate: typeof st.lastStudyDate === "string" ? st.lastStudyDate : null
    };
    const owners = new Map(state2.words.map((w) => [w.id, w.deckId]));
    function readDay(saved, deckId, legacy = false) {
      const belongs = (id) => legacy ? wordIds.has(id) : owners.get(id) === deckId;
      const t = freshToday(String(saved.date || dayStr(Date.now())));
      t.totalReview = Number(saved.totalReview) || 0;
      t.totalNew = Number(saved.totalNew) || 0;
      t.doneReview = Number(saved.doneReview) || 0;
      t.doneNew = Number(saved.doneNew) || 0;
      t.seconds = Number(saved.seconds) || 0;
      t.studied = Array.isArray(saved.studied) ? saved.studied.filter((id) => belongs(id)) : [];
      t.seq = Number(saved.seq) || 1;
      t.extraRound = !!saved.extraRound;
      t.progressBefore = {};
      const rawBefore = saved.progressBefore;
      if (rawBefore && typeof rawBefore === "object" && !Array.isArray(rawBefore)) {
        for (const [wid, prev] of Object.entries(rawBefore)) {
          if (!belongs(wid)) continue;
          t.progressBefore[wid] = prev && typeof prev === "object" ? { ...prev } : null;
        }
      }
      const rawStatsBefore = saved.statsBefore;
      t.statsBefore = rawStatsBefore && typeof rawStatsBefore === "object" ? {
        totalAnswered: Number.isFinite(rawStatsBefore.totalAnswered) ? Math.max(0, rawStatsBefore.totalAnswered) : 0,
        streakDays: Number.isFinite(rawStatsBefore.streakDays) ? Math.max(0, rawStatsBefore.streakDays) : 0,
        lastStudyDate: typeof rawStatsBefore.lastStudyDate === "string" ? rawStatsBefore.lastStudyDate : null
      } : null;
      const readItems = (items) => (Array.isArray(items) ? items : []).filter((it) => it && belongs(it.wordId)).map((it) => ({
        qid: Number.isFinite(it.qid) ? it.qid : t.seq++,
        wordId: it.wordId,
        type: it.type === "new" ? "new" : "review",
        added: !!it.added,
        retry: !!it.retry,
        counted: it.counted !== false,
        done: !!it.done,
        early: !!it.early,
        verify: !!it.verify,
        dueAt: it.retry && !it.verify ? null : Number.isFinite(it.dueAt) ? it.dueAt : null,
        doneAt: typeof it.doneAt === "number" ? it.doneAt : null,
        dropped: !!it.dropped,
        group: Number.isFinite(it.group) ? it.group : 0
      }));
      t.queue = readItems(saved.queue);
      if (legacy) t.parked = readItems(saved.parked).filter((it) => (it.retry || it.added) && !it.done);
      for (const item of t.queue) t.seq = Math.max(t.seq, item.qid + 1);
      const hasSnapshot = Object.prototype.hasOwnProperty.call(saved, "progressBefore");
      if (!hasSnapshot && t.studied.length) {
        const todayStart = (/* @__PURE__ */ new Date(`${t.date}T00:00:00`)).getTime();
        const dueToday = Number.isFinite(todayStart) ? todayStart - 1e3 : 0;
        for (const wid of t.studied) {
          const p = state2.progress[wid];
          const item = t.queue.find((it) => it.wordId === wid && !it.retry) || null;
          if (item && item.early) {
            t.progressBefore[wid] = p && typeof p === "object" ? { ...p } : null;
          } else if (item && item.type === "new") {
            t.progressBefore[wid] = null;
          } else if (item && item.type === "review") {
            t.progressBefore[wid] = p && typeof p === "object" ? { ...p, due: dueToday, graduated: false } : null;
          } else {
            const isReview = p && typeof p === "object" && (p.answered || 0) >= 2;
            t.progressBefore[wid] = isReview ? { ...p, due: dueToday, graduated: false } : null;
          }
        }
        const answeredToday = t.queue.filter((it) => it.done && (it.counted || it.retry)).length;
        t.statsBefore = {
          totalAnswered: Math.max(0, (state2.stats.totalAnswered || 0) - answeredToday),
          streakDays: state2.stats.streakDays || 0,
          lastStudyDate: state2.stats.lastStudyDate || null
        };
      }
      t.deckId = deckId;
      t.answers = Number.isSafeInteger(saved.answers) ? Math.max(0, saved.answers) : t.doneNew + t.doneReview;
      t.planKey = typeof saved.planKey === "string" ? saved.planKey : null;
      if (Number.isInteger(saved.summaryGroup) && t.queue.some((it) => it.group === saved.summaryGroup && it.done)) {
        t.summaryGroup = saved.summaryGroup;
      }
      if (Array.isArray(saved.drill?.ids)) {
        const ids = [...new Set(saved.drill.ids.filter(belongs))];
        const total = Math.max(ids.length, Number(saved.drill.total) || 0);
        if (ids.length) t.drill = { ids, total };
      }
      return t;
    }
    const active = state2.settings.activeDeckId;
    if (raw.today && typeof raw.today === "object") {
      const legacy = !raw.today.deckId;
      state2.today = readDay(raw.today, active, legacy);
      if (legacy) splitLegacyDay(state2, owners);
      const seen = /* @__PURE__ */ new Set([active]);
      for (const day of Array.isArray(raw.otherDays) ? raw.otherDays : []) {
        if (!deckIds.has(day?.deckId) || seen.has(day.deckId) || day.date !== state2.today.date) continue;
        state2.otherDays.push(readDay(day, day.deckId));
        seen.add(day.deckId);
      }
    }
    if (Number.isFinite(s2.shiftDays) && s2.shiftDays >= 1) {
      const offset = Math.min(3650, Math.floor(s2.shiftDays)) * DAY_MS;
      const moveBack = (record, key) => {
        if (Number.isFinite(record?.[key])) record[key] -= offset;
      };
      for (const p of Object.values(progress)) {
        moveBack(p, "due");
        moveBack(p, "lastReviewAt");
      }
      for (const t of [state2.today, ...state2.otherDays].filter(Boolean)) {
        for (const p of Object.values(t.progressBefore)) {
          moveBack(p, "due");
          moveBack(p, "lastReviewAt");
        }
        const oldDate = Date.parse(t.date + "T12:00:00");
        if (Number.isFinite(oldDate)) t.date = dayStr(oldDate - offset);
        for (const item of t.queue) {
          moveBack(item, "dueAt");
          moveBack(item, "doneAt");
        }
      }
    }
    return state2;
  }
  function readSnapshot(raw) {
    if (typeof raw === "string") raw = JSON.parse(raw);
    if (!raw || !Array.isArray(raw.words) || !Array.isArray(raw.decks) || !raw.progress || typeof raw.progress !== "object" || Array.isArray(raw.progress) || Object.values(raw.progress).some((p) => !p || typeof p !== "object" || Array.isArray(p)) || raw.app && raw.app !== BACKUP_APP || raw.version > BACKUP_VERSION) {
      throw new Error("无法识别存档格式");
    }
    const state2 = normalizeState(raw);
    if (state2.words.length !== raw.words.length || state2.decks.length !== raw.decks.length || new Set(state2.words.map((w) => w.id)).size !== state2.words.length || new Set(state2.decks.map((d) => d.id)).size !== state2.decks.length || Object.keys(state2.progress).length !== Object.keys(raw.progress).length) {
      throw new Error("存档中的词库或进度不完整");
    }
    return state2;
  }
  function buildBackup(state2, now = Date.now()) {
    return {
      app: BACKUP_APP,
      version: BACKUP_VERSION,
      exportedAt: new Date(now).toISOString(),
      decks: state2.decks,
      words: state2.words,
      progress: state2.progress,
      settings: state2.settings,
      stats: state2.stats,
      today: state2.today,
      otherDays: state2.otherDays
    };
  }
  function exportBackupText(state2, now = Date.now()) {
    return JSON.stringify(buildBackup(state2, now), null, 2);
  }
  function isBackupObject(obj) {
    return !!(obj && typeof obj === "object" && (obj.app === BACKUP_APP || Array.isArray(obj.decks) && Array.isArray(obj.words) && obj.progress && typeof obj.progress === "object"));
  }
  function restoreFromBackup(obj, now = Date.now()) {
    if (!isBackupObject(obj)) throw new Error("不是有效的备份文件");
    if (!Array.isArray(obj.decks) || !Array.isArray(obj.words)) throw new Error("备份缺少词库数据");
    const state2 = readSnapshot(obj);
    resumeDay(state2, now);
    state2.settings.onboarded = true;
    return state2;
  }
  function stripBom(text) {
    return String(text || "").replace(/^\uFEFF/, "");
  }
  function splitLegacyDay(state2, owners) {
    const active = state2.today;
    const days = /* @__PURE__ */ new Map([[active.deckId, active]]);
    function ownerDay(id) {
      const deckId = owners.get(id);
      if (!days.has(deckId)) {
        const day = { ...freshToday(active.date), deckId, seq: active.seq };
        days.set(deckId, day);
        state2.otherDays.push(day);
      }
      return days.get(deckId);
    }
    const items = [...active.queue, ...active.parked];
    delete active.parked;
    active.queue = [];
    for (const item of items) {
      const day = ownerDay(item.wordId);
      day.queue.push(item);
      day.seq = Math.max(day.seq, item.qid + 1);
    }
    for (const [id, prev] of Object.entries(active.progressBefore)) {
      const day = ownerDay(id);
      if (day === active) continue;
      day.progressBefore[id] = prev;
      delete active.progressBefore[id];
    }
    active.studied = active.studied.filter((id) => {
      const day = ownerDay(id);
      if (day === active) return true;
      day.studied.push(id);
      return false;
    });
    for (const day of state2.otherDays) {
      day.statsBefore = active.statsBefore;
      for (const [id, prev] of Object.entries(day.progressBefore)) {
        const field = prev ? "doneReview" : "doneNew";
        if (active[field] > 0) {
          active[field]--;
          day[field]++;
        }
        day.answers += Math.max(0, (state2.progress[id]?.answered || 0) - (prev?.answered || 0));
      }
    }
    const answered = active.statsBefore ? state2.stats.totalAnswered - active.statsBefore.totalAnswered : active.answers;
    active.answers = Math.max(0, answered - state2.otherDays.reduce((sum, day) => sum + day.answers, 0));
  }

  // src/importer.js
  var FIELDS = ["word", "phonetic", "meaning", "example", "exampleZh"];
  var FIELD_LABELS = { word: "单词", phonetic: "音标", meaning: "释义", example: "例句", exampleZh: "例句翻译" };
  var ALIASES = {
    word: ["word", "words", "term", "headword", "spelling", "english", "vocab", "vocabulary", "单词", "英文", "英文单词", "词汇", "单词拼写"],
    phonetic: ["phonetic", "phonetics", "ipa", "pronunciation", "音标", "读音", "发音"],
    meaning: ["meaning", "definition", "translation", "sense", "explain", "释义", "中文", "中文释义", "意思", "词义", "解释", "翻译"],
    exampleZh: ["exampleZh", "exampleCn", "exampleTranslation", "sentenceTranslation", "例句翻译", "例句中文", "中文例句", "例句译文", "译文"],
    example: ["example", "examples", "sentence", "sample", "例句", "例子", "示例"]
  };
  function normalizeHeader(s2) {
    return String(s2 || "").trim().toLowerCase().replace(/[\s_\-:：/\\()（）[\]【】.。]+/g, "");
  }
  var CJK_RE = /[\u4e00-\u9fff]/;
  function aliasMatch(text, field) {
    const n = normalizeHeader(text);
    if (!n) return false;
    if (field !== "exampleZh" && ALIASES.exampleZh.some((a) => n === normalizeHeader(a))) return false;
    for (const alias of ALIASES[field]) {
      const a = normalizeHeader(alias);
      if (n === a) return true;
      if (CJK_RE.test(a) && n.includes(a)) return true;
    }
    return false;
  }
  function guessHeaderMapping(firstRow) {
    if (!firstRow || !firstRow.length) return null;
    const mapping = { word: -1, phonetic: -1, meaning: -1, example: -1, exampleZh: -1 };
    let matched = 0;
    firstRow.forEach((cell, i) => {
      for (const f2 of FIELDS) {
        if (mapping[f2] === -1 && aliasMatch(cell, f2)) {
          mapping[f2] = i;
          matched += 1;
          break;
        }
      }
    });
    if (mapping.word === -1) return null;
    return matched >= 1 ? mapping : null;
  }
  function detectDelimiter(text) {
    const lines = stripBom(text).split(/\r?\n/).filter((l) => l.trim()).slice(0, 30);
    if (!lines.length) return null;
    const candidates = ["	", "|", ",", ";"];
    let best = null;
    let bestScore = 0;
    for (const d of candidates) {
      let lineHits = 0;
      let count = 0;
      for (const line of lines) {
        const c = line.split(d).length - 1;
        if (c > 0) lineHits += 1;
        count += c;
      }
      const score = lineHits * 100 + count;
      if (score > bestScore) {
        bestScore = score;
        best = d;
      }
    }
    return bestScore > 0 ? best : null;
  }
  function splitDelimitedLine(line, delim) {
    let s2 = line.trim();
    if (delim === "|") {
      if (s2.startsWith("|")) s2 = s2.slice(1);
      if (s2.endsWith("|")) s2 = s2.slice(0, -1);
    }
    const cells = [];
    let cur = "";
    let inQ = false;
    for (let i = 0; i < s2.length; i++) {
      const c = s2[i];
      if (inQ) {
        if (c === '"') {
          if (s2[i + 1] === '"') {
            cur += '"';
            i++;
          } else inQ = false;
        } else cur += c;
      } else if (c === '"' && cur.trim() === "") {
        inQ = true;
      } else if (c === delim) {
        cells.push(cur.trim());
        cur = "";
      } else cur += c;
    }
    cells.push(cur.trim());
    return cells;
  }
  function isMarkdownSeparator(line) {
    const t = line.trim();
    if (!t.includes("-")) return false;
    return /^[\s|:\-]+$/.test(t);
  }
  function defaultMapping(columnCount) {
    if (columnCount <= 1) return { word: 0, phonetic: -1, meaning: -1, example: -1, exampleZh: -1 };
    if (columnCount === 2) return { word: 0, phonetic: -1, meaning: 1, example: -1, exampleZh: -1 };
    if (columnCount === 3) return { word: 0, phonetic: 1, meaning: 2, example: -1, exampleZh: -1 };
    return { word: 0, phonetic: 1, meaning: 2, example: 3, exampleZh: columnCount === 5 ? 4 : -1 };
  }
  function parseTextTable(text, opts = {}) {
    const clean = stripBom(text).replace(/\r\n?/g, "\n");
    const delimiter = opts.delimiter !== void 0 ? opts.delimiter : detectDelimiter(clean);
    const lines = clean.split("\n").map((l) => l.trim()).filter((l) => l && !isMarkdownSeparator(l));
    let rows = lines.map((l) => delimiter ? splitDelimitedLine(l, delimiter) : [l]);
    rows = rows.filter((r) => r.some((c) => c !== ""));
    if (!rows.length) {
      return { delimiter, headerSkipped: false, headers: null, mapping: defaultMapping(1), rows: [], columns: 1 };
    }
    let headers = null;
    let headerSkipped = false;
    let mapping = guessHeaderMapping(rows[0]);
    if (mapping) {
      headerSkipped = true;
      headers = rows[0];
      rows = rows.slice(1);
    } else {
      mapping = defaultMapping(Math.max(...rows.map((r) => r.length)));
    }
    const columns = Math.max(
      headers ? headers.length : 0,
      1,
      ...rows.map((r) => r.length)
    );
    rows = rows.map((r) => {
      const copy = r.slice();
      while (copy.length < columns) copy.push("");
      return copy;
    });
    return { delimiter, headerSkipped, headers, mapping, rows, columns };
  }
  function mapRowToWord(row, mapping) {
    const get = (idx) => idx != null && idx >= 0 ? String(row[idx] ?? "").trim() : "";
    return {
      word: get(mapping.word),
      phonetic: get(mapping.phonetic),
      meaning: get(mapping.meaning),
      example: get(mapping.example),
      exampleZh: get(mapping.exampleZh)
    };
  }
  function dedupeWords(records) {
    const map = /* @__PURE__ */ new Map();
    let duplicates = 0;
    let emptySkipped = 0;
    for (const r of records) {
      const word = String(r && r.word ? r.word : "").trim();
      if (!word) {
        emptySkipped += 1;
        continue;
      }
      const key = word.toLowerCase().replace(/\s+/g, " ");
      if (map.has(key)) {
        duplicates += 1;
        const prev = map.get(key);
        if (r.exampleZh && r.example && (!prev.example || prev.example === r.example) && !prev.exampleZh) {
          prev.exampleZh = String(r.exampleZh).trim();
        }
        for (const f2 of ["phonetic", "meaning", "example", "forms", "synonyms"]) {
          if (!prev[f2] && r[f2]) prev[f2] = String(r[f2]).trim();
        }
        continue;
      }
      map.set(key, {
        word,
        phonetic: String(r.phonetic || "").trim(),
        meaning: String(r.meaning || "").trim(),
        example: String(r.example || "").trim(),
        exampleZh: r.example ? String(r.exampleZh || "").trim() : "",
        forms: String(r.forms || "").trim(),
        synonyms: String(r.synonyms || "").trim()
      });
    }
    return { words: [...map.values()], duplicates, emptySkipped };
  }
  function buildWordsFromTable(parsed) {
    const records = parsed.rows.map((row) => mapRowToWord(row, parsed.mapping));
    return dedupeWords(records);
  }
  function pickField(obj, field) {
    if (!obj || typeof obj !== "object") return "";
    for (const [k, v] of Object.entries(obj)) {
      if (v == null) continue;
      if (normalizeHeader(k) === normalizeHeader(field)) return v;
      if (ALIASES[field] && aliasMatch(k, field)) return v;
    }
    return "";
  }
  function toText(v) {
    if (v == null) return "";
    if (Array.isArray(v)) return v.map(toText).filter(Boolean).join("\n");
    if (typeof v === "object") return JSON.stringify(v);
    return String(v).trim();
  }
  function mapJSONWordItem(item) {
    if (typeof item === "string") return { word: item.trim(), phonetic: "", meaning: "", example: "" };
    if (!item || typeof item !== "object") return null;
    return {
      word: toText(pickField(item, "word")),
      phonetic: toText(pickField(item, "phonetic")),
      meaning: toText(pickField(item, "meaning")),
      example: toText(pickField(item, "example")),
      exampleZh: toText(pickField(item, "exampleZh")),
      forms: toText(pickField(item, "forms")),
      synonyms: toText(pickField(item, "synonyms"))
    };
  }
  function parseJSONImport(text) {
    let data;
    try {
      data = JSON.parse(stripBom(text));
    } catch (e) {
      throw new Error("JSON 格式错误：" + e.message);
    }
    if (isDeckShareObject(data)) {
      const records2 = [];
      for (const item of data.words) {
        const rec = mapJSONWordItem(item);
        if (rec) records2.push(rec);
      }
      const { words: words2, duplicates: duplicates2, emptySkipped: emptySkipped2 } = dedupeWords(records2);
      return {
        type: "words",
        format: "deck",
        sharedDeck: true,
        name: toText(data.name || data.deckName || data.title || ""),
        words: words2,
        duplicates: duplicates2,
        emptySkipped: emptySkipped2
      };
    }
    if (isBackupObject(data)) return { type: "backup", data };
    let name = "";
    let list = null;
    if (Array.isArray(data)) list = data;
    else if (data && typeof data === "object" && Array.isArray(data.words)) {
      list = data.words;
      name = toText(data.name || data.deckName || data.title || "");
    } else if (data && typeof data === "object" && pickField(data, "word")) {
      list = [data];
    }
    if (!list) throw new Error("无法识别的 JSON 格式：需要单词数组、{ name, words } 对象或完整备份");
    const records = [];
    for (const item of list) {
      const rec = mapJSONWordItem(item);
      if (rec) records.push(rec);
    }
    const { words, duplicates, emptySkipped } = dedupeWords(records);
    return { type: "words", name, words, duplicates, emptySkipped };
  }
  function looksLikeJSON(text) {
    const t = stripBom(text).trim();
    return t.startsWith("{") || t.startsWith("[");
  }
  function parseImportText(text, opts = {}) {
    const clean = stripBom(text);
    if (!clean.trim()) throw new Error("内容为空");
    if (opts.forceJSON || looksLikeJSON(clean) && tryJSON(clean)) {
      const r = parseJSONImport(clean);
      if (r.type === "backup") return { type: "backup", data: r.data };
      return {
        type: "words",
        format: r.format || "json",
        sharedDeck: !!r.sharedDeck,
        deckName: r.name,
        words: r.words,
        duplicates: r.duplicates,
        emptySkipped: r.emptySkipped
      };
    }
    const parsed = parseTextTable(clean, opts);
    const built = buildWordsFromTable(parsed);
    return {
      type: "words",
      format: "table",
      parsed,
      deckName: "",
      words: built.words,
      duplicates: built.duplicates,
      emptySkipped: built.emptySkipped,
      totalRows: parsed.rows.length
    };
  }
  function tryJSON(text) {
    try {
      JSON.parse(text);
      return true;
    } catch {
      return false;
    }
  }

  // src/lookup.js
  var chunkCache = /* @__PURE__ */ new Map();
  function chunkName(word) {
    const ch = word[0].toLowerCase();
    return /^[a-z]$/.test(ch) ? ch : "other";
  }
  async function loadChunk(ch) {
    if (chunkCache.has(ch)) return chunkCache.get(ch);
    const res = await fetch(`data/dict/${ch}.json`, { cache: "force-cache" });
    if (!res.ok) throw new Error("离线词表分片不存在: " + ch);
    const buf = await res.arrayBuffer();
    const text = new TextDecoder("utf-8").decode(buf);
    const arr = JSON.parse(text);
    const map = /* @__PURE__ */ new Map();
    for (const row of arr) {
      if (!Array.isArray(row) || !row[0]) continue;
      map.set(String(row[0]).toLowerCase(), {
        w: row[0],
        p: row[1] || "",
        m: row[2] || "",
        f: row[3] || ""
      });
    }
    chunkCache.set(ch, map);
    return map;
  }
  function validWord(word) {
    return /^[A-Za-z][A-Za-z'\- ]*$/.test(String(word || "").trim());
  }
  async function lookupOffline(word) {
    const w = String(word || "").trim();
    if (!validWord(w)) return null;
    try {
      const map = await loadChunk(chunkName(w));
      const hit = map.get(w.toLowerCase());
      if (!hit) return null;
      return { phonetic: hit.p || "", meaning: hit.m || "", forms: hit.f || "", source: "offline" };
    } catch (e) {
      console.warn("离线查词失败", e);
      return null;
    }
  }
  async function lookupOnline(word) {
    const w = String(word || "").trim();
    if (!validWord(w)) return null;
    try {
      const url = `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(w)}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(8e3) });
      if (!res.ok) return null;
      const data = await res.json();
      const entry = Array.isArray(data) ? data[0] : null;
      if (!entry) return null;
      let phonetic = entry.phonetic || "";
      for (const ph of entry.phonetics || []) {
        if (ph && ph.text) {
          phonetic = ph.text;
          break;
        }
      }
      const lines = [];
      for (const m of entry.meanings || []) {
        const defs = (m.definitions || []).map((d) => d && d.definition).filter(Boolean).slice(0, 2);
        if (defs.length) lines.push(`[${m.partOfSpeech || ""}] ${defs.join("; ")}`);
        if (lines.length >= 3) break;
      }
      if (!lines.length) return null;
      return { phonetic, meaning: lines.join("\n"), source: "online" };
    } catch (e) {
      console.warn("在线查词失败", e);
      return null;
    }
  }
  async function lookupWord(word) {
    const offline = await lookupOffline(word);
    if (offline) return offline;
    const online = await lookupOnline(word);
    if (online) return online;
    return null;
  }
  var POS_TAGS = { n: "n", v: "v", adj: "adj", adv: "adv" };
  var POS_MARKERS = {
    n: "n",
    v: "v",
    vt: "v",
    vi: "v",
    vlink: "v",
    a: "adj",
    adj: "adj",
    ad: "adv",
    adv: "adv",
    prep: "prep",
    conj: "conj",
    pron: "pron",
    num: "num",
    int: "int",
    interj: "int",
    art: "art",
    aux: "aux",
    modal: "v",
    usage: "other"
  };
  var GENERIC_ONE = new Set("使做说干弄搞为成让叫来去到在有是能会要把被给".split(""));
  function parsePosBlocks(text) {
    const blocks = {};
    let cur = null;
    const re = /^((?:(?:n|vt|vi|v|vlink|a|adj|ad|adv|prep|conj|pron|num|int|interj|art|aux|modal|usage)\.\s*)+)/i;
    for (const line of String(text || "").split(/\n/)) {
      let rest = line.trim();
      let pos = [];
      const m = re.exec(rest);
      if (m) {
        const toks = m[1].match(/[a-z]+\./gi) || [];
        pos = [...new Set(toks.map((t) => POS_MARKERS[t.replace(".", "").toLowerCase()]).filter(Boolean))];
        rest = rest.slice(m[0].length);
        cur = pos[0] || cur;
      }
      if (!rest) continue;
      for (const p of pos.length ? pos : cur ? [cur] : ["other"]) (blocks[p] || (blocks[p] = [])).push(rest);
    }
    return blocks;
  }
  function cjkChunks(text) {
    return String(text || "").split(/[^\u4e00-\u9fff]+/).map((s2) => s2.trim()).filter(Boolean);
  }
  function headSense(meaning, offlineMeaning) {
    const blocks = parsePosBlocks(meaning || offlineMeaning || "");
    let pos = Object.keys(blocks)[0] || null;
    let text = pos ? blocks[pos].join(" ") : String(meaning || offlineMeaning || "");
    if (!text && offlineMeaning) {
      const b2 = parsePosBlocks(offlineMeaning);
      pos = Object.keys(b2)[0] || null;
      text = pos ? b2[pos].join(" ") : "";
    }
    let chunks = cjkChunks(text);
    const meaningful = chunks.filter((c) => c.length > 1 || !GENERIC_ONE.has(c));
    if (meaningful.length) chunks = meaningful;
    return { pos, chunks };
  }
  async function lookupEntry(word) {
    try {
      const map = await loadChunk(chunkName(word));
      return map.get(String(word || "").trim().toLowerCase()) || null;
    } catch {
      return null;
    }
  }
  async function lookupSynonyms(word, meaning = "") {
    const w = String(word || "").trim();
    if (!validWord(w)) return "";
    const headEntry = await lookupEntry(w);
    const head = headSense(meaning, headEntry ? headEntry.m : "");
    if (!head.chunks.length) return "";
    const headForms = headEntry ? String(headEntry.f || "") : "";
    let data = [];
    try {
      const res = await fetch(
        `https://api.datamuse.com/words?rel_syn=${encodeURIComponent(w)}&max=100&md=fp`,
        { signal: AbortSignal.timeout(6e3) }
      );
      if (!res.ok) return "";
      data = await res.json();
    } catch (e) {
      console.warn("Datamuse 近义词查询失败", e);
      return "";
    }
    const cands = [];
    for (const item of Array.isArray(data) ? data : []) {
      const cw = String(item && item.word || "").trim();
      if (!cw || cw.toLowerCase() === w.toLowerCase()) continue;
      let f2 = 0;
      const tags = [];
      for (const t of item && item.tags || []) {
        if (String(t).startsWith("f:")) f2 = parseFloat(String(t).slice(2)) || 0;
        else if (POS_TAGS[t]) tags.push(POS_TAGS[t]);
      }
      if (f2 < 1.5) continue;
      if (head.pos && head.pos !== "other" && !tags.includes(head.pos)) continue;
      if (headForms && new RegExp(`\\b${cw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(headForms)) continue;
      cands.push({ word: cw, f: f2 });
    }
    cands.sort((a, b) => b.f - a.f);
    const out = [];
    for (const c of cands) {
      if (out.length >= 3) break;
      const entry = await lookupEntry(c.word);
      if (!entry) continue;
      const blocks = parsePosBlocks(entry.m);
      let text;
      if (head.pos && head.pos !== "other") text = (blocks[head.pos] || []).join(" ");
      else text = entry.m;
      if (!text.trim()) continue;
      const cchunks = cjkChunks(text);
      const fit = head.chunks.some(
        (hc) => hc.length === 1 ? cchunks.some((cc) => cc.includes(hc)) : cchunks.some((cc) => cc === hc)
      );
      if (fit) out.push(c.word);
    }
    return out.join(", ");
  }
  var examplesPromise = null;
  async function loadBundledExamples() {
    if (!examplesPromise) {
      examplesPromise = fetch("data/examples.json", { cache: "force-cache" }).then((res) => res.ok ? res.json() : {}).catch(() => ({}));
    }
    return examplesPromise;
  }
  async function lookupBundledExample(word) {
    const key = String(word || "").trim().toLowerCase();
    if (!key) return "";
    try {
      const map = await loadBundledExamples();
      return String(map && map[key] || "").trim();
    } catch {
      return "";
    }
  }
  var POS_FULL = { n: "noun", v: "verb", adj: "adjective", adv: "adverb" };
  async function lookupExampleOnline(word, meaning = "") {
    const w = String(word || "").trim();
    if (!validWord(w)) return "";
    try {
      const res = await fetch(
        `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(w)}`,
        { signal: AbortSignal.timeout(8e3) }
      );
      if (!res.ok) return "";
      const data = await res.json();
      const head = headSense(meaning, "");
      const want = head.pos && POS_FULL[head.pos] ? POS_FULL[head.pos] : "";
      let fallback = "";
      for (const entry of Array.isArray(data) ? data : []) {
        for (const m of entry.meanings || []) {
          for (const d of m.definitions || []) {
            const ex = String(d && d.example || "").trim();
            if (!ex) continue;
            if (want && m.partOfSpeech === want) return ex;
            if (!fallback) fallback = ex;
          }
        }
      }
      return fallback;
    } catch (e) {
      console.warn("在线例句查询失败", e);
      return "";
    }
  }
  async function lookupExample(word, meaning = "") {
    const bundled = await lookupBundledExample(word);
    if (bundled) return bundled;
    return lookupExampleOnline(word, meaning);
  }

  // src/native.js
  init_dist();
  var NOTIFICATION_ID = 9001;
  var REMINDER_CHANNEL_ID = "study-reminder";
  var REMINDER_BASE_ID = 9100;
  var REMINDER_WINDOW_DAYS = 60;
  function parseReminderTime(value) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(value || "20:00");
    return {
      hour: m ? Math.min(23, Math.max(0, parseInt(m[1], 10))) : 20,
      minute: m ? Math.min(59, Math.max(0, parseInt(m[2], 10))) : 0
    };
  }
  function buildReminderTimes(hour, minute, days = REMINDER_WINDOW_DAYS, now = Date.now()) {
    const first = new Date(now);
    first.setHours(hour, minute, 0, 0);
    if (first.getTime() <= now + 1e3) first.setDate(first.getDate() + 1);
    const out = [];
    for (let i = 0; i < days; i++) {
      out.push(new Date(first.getTime()));
      first.setDate(first.getDate() + 1);
    }
    return out;
  }
  function reminderCancelList() {
    const list = [{ id: NOTIFICATION_ID }];
    for (let i = 0; i < REMINDER_WINDOW_DAYS; i++) list.push({ id: REMINDER_BASE_ID + i });
    return list;
  }
  function isNative() {
    try {
      return Capacitor.isNativePlatform();
    } catch {
      return false;
    }
  }
  async function syncStatusBar(dark) {
    if (!isNative()) return;
    try {
      const { StatusBar: StatusBar2, Style: Style2 } = await Promise.resolve().then(() => (init_esm(), esm_exports));
      await StatusBar2.setStyle({ style: dark ? Style2.Dark : Style2.Light });
    } catch (e) {
      console.warn("设置状态栏样式失败", e);
    }
  }
  async function speak(text, lang = "en-US") {
    const t = String(text || "").trim();
    if (!t) return false;
    if (isNative()) {
      try {
        const { TextToSpeech: TextToSpeech2 } = await Promise.resolve().then(() => (init_esm2(), esm_exports2));
        await TextToSpeech2.stop();
        await TextToSpeech2.speak({ text: t, lang, rate: 0.95, pitch: 1, volume: 1 });
        return true;
      } catch (e) {
        console.warn("原生 TTS 失败，尝试 web speechSynthesis", e);
      }
    }
    try {
      if (typeof globalThis.speechSynthesis === "undefined") return false;
      const u2 = new SpeechSynthesisUtterance(t);
      u2.lang = lang;
      u2.rate = 0.95;
      globalThis.speechSynthesis.cancel();
      globalThis.speechSynthesis.speak(u2);
      return true;
    } catch (e) {
      console.warn("speechSynthesis 不可用", e);
      return false;
    }
  }
  async function requestNotificationPermission() {
    if (!isNative()) return "web";
    try {
      const { LocalNotifications: LocalNotifications2 } = await Promise.resolve().then(() => (init_esm3(), esm_exports3));
      const cur = await LocalNotifications2.checkPermissions();
      if (cur.display === "granted") return "granted";
      const res = await LocalNotifications2.requestPermissions();
      return res.display;
    } catch (e) {
      console.warn("通知权限请求失败", e);
      return "error";
    }
  }
  async function syncDailyReminder(settings, options = {}) {
    if (!isNative()) return { ok: false, message: "浏览器中仅保存设置，不发送系统通知" };
    const promptExact = !!options.promptExact;
    try {
      const { LocalNotifications: LocalNotifications2 } = await Promise.resolve().then(() => (init_esm3(), esm_exports3));
      try {
        await LocalNotifications2.cancel({ notifications: reminderCancelList() });
      } catch {
      }
      if (!settings.reminderOn) return { ok: true, message: "已关闭每日提醒" };
      const { hour, minute } = parseReminderTime(settings.reminderTime);
      const perm = await requestNotificationPermission();
      if (perm !== "granted") {
        return { ok: false, message: "未获得通知权限，请在系统设置中允许“背单词”发送通知" };
      }
      try {
        await LocalNotifications2.createChannel({
          id: REMINDER_CHANNEL_ID,
          name: "每日学习提醒",
          description: "每天定时提醒你回来背单词",
          importance: 4,
          visibility: 1,
          vibration: true,
          lights: true
        });
      } catch (e) {
        console.warn("创建提醒渠道失败，将使用默认渠道", e);
      }
      let exact = false;
      try {
        const st = await LocalNotifications2.checkExactNotificationSetting();
        exact = st?.exact_alarm === "granted";
      } catch {
        exact = true;
      }
      if (!exact && promptExact && typeof LocalNotifications2.changeExactNotificationSetting === "function") {
        try {
          const st = await LocalNotifications2.changeExactNotificationSetting();
          exact = st?.exact_alarm === "granted";
        } catch (e) {
          console.warn("请求精确闹钟权限失败", e);
        }
      }
      const times = buildReminderTimes(hour, minute, REMINDER_WINDOW_DAYS, Date.now());
      const notifications = times.map((date, idx) => ({
        id: REMINDER_BASE_ID + idx,
        title: "背单词",
        body: "今天的单词还在等你，打开 App 学几个吧 📖",
        channelId: REMINDER_CHANNEL_ID,
        autoCancel: true,
        isExactNotification: exact,
        schedule: { at: date.toISOString(), allowWhileIdle: true }
      }));
      const res = await LocalNotifications2.schedule({
        notifications
      });
      const label = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
      let suffix = "";
      if (!exact) suffix = "（系统未允许精确闹钟，可能延迟几分钟；可在系统设置中允许“闹钟和提醒”）";
      if (res && res.warning) suffix += `（${res.warning.message || "可能略有延迟"}）`;
      return { ok: true, message: `已设置每日 ${label} 提醒${suffix}`, exact, count: times.length };
    } catch (e) {
      console.warn("设置提醒失败", e);
      return { ok: false, message: "设置提醒失败：" + (e?.message || e) };
    }
  }
  async function exportBackupFile(jsonText, fileName, options = {}) {
    const title = options.title || "背单词备份";
    const text = options.text || "背单词数据备份（可在设置中恢复）";
    const dialogTitle = options.dialogTitle || "导出备份";
    if (isNative()) {
      try {
        const { Filesystem: Filesystem2, Directory: Directory2, Encoding: Encoding2 } = await Promise.resolve().then(() => (init_esm4(), esm_exports4));
        const { Share: Share2 } = await Promise.resolve().then(() => (init_esm5(), esm_exports5));
        await Filesystem2.writeFile({
          path: fileName,
          data: jsonText,
          directory: Directory2.Cache,
          encoding: Encoding2.UTF8
        });
        const uriRes = await Filesystem2.getUri({ directory: Directory2.Cache, path: fileName });
        await Share2.share({
          title,
          text,
          url: uriRes.uri,
          dialogTitle
        });
        return { ok: true };
      } catch (e) {
        console.warn("原生导出失败，尝试浏览器下载", e);
      }
    }
    try {
      const blob = new Blob([jsonText], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2e3);
      return { ok: true };
    } catch (e) {
      return { ok: false, message: "导出失败：" + (e?.message || e) };
    }
  }

  // src/dom.js
  function escapeHtml(s2) {
    return String(s2 == null ? "" : s2).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function icon(name, cls = "") {
    const paths = {
      search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/>',
      star: '<path d="M12 3.4l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.6l5.9-.8z"/>',
      more: '<circle cx="5" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.5" fill="currentColor" stroke="none"/>',
      back: '<path d="M15 5l-7 7 7 7"/>',
      speaker: '<path d="M4 9.5v5h3.8L13 18.5V5.5L7.8 9.5H4z"/><path d="M16.3 8.7a4.8 4.8 0 010 6.6"/><path d="M18.7 6.3a8 8 0 010 11.4"/>',
      book: '<path d="M4 5.5A2.5 2.5 0 016.5 3H20v15H6.5A2.5 2.5 0 004 20.5z"/><path d="M4 20.5A2.5 2.5 0 016.5 18H20"/>',
      layers: '<path d="M12 3.5l8.5 4.6L12 12.7 3.5 8.1 12 3.5z"/><path d="M3.5 12.4L12 17l8.5-4.6"/><path d="M3.5 16.6L12 21.2l8.5-4.6"/>',
      chart: '<path d="M4 20V11"/><path d="M10 20V4"/><path d="M16 20v-6"/><path d="M22 20H2"/>',
      settings: '<path d="M4 6h9"/><path d="M17 6h3"/><path d="M4 12h3"/><path d="M11 12h9"/><path d="M4 18h7"/><path d="M15 18h5"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="13" cy="18" r="2"/>',
      plus: '<path d="M12 5v14M5 12h14"/>',
      trash: '<path d="M4 7h16"/><path d="M9 7V4.5h6V7"/><path d="M6.5 7l1 13h9l1-13"/>',
      edit: '<path d="M4 20h4l10.5-10.5a2.1 2.1 0 00-3-3L5 17v3z"/><path d="M13.5 7.5l3 3"/>',
      file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9 12h6M9 16h6"/>',
      clipboard: '<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9.5 4V3h5v1"/><path d="M9 10h6M9 14h6"/>',
      keyboard: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8"/>',
      flame: '<path d="M12 3s5 4.5 5 9a5 5 0 01-10 0c0-2 1-3.5 2-4.5 0 1.8 1 3 2.5 3C11 8 11 5.5 12 3z"/>',
      clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
      starFill: '<path d="M12 3.4l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.6l5.9-.8z" fill="currentColor"/>',
      restart: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>',
      sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6L6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/>',
      moon: '<path d="M20 14.5A8.5 8.5 0 019.5 4a7 7 0 1010.5 10.5z"/>',
      auto: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>'
    };
    return `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || ""}</svg>`;
  }
  var toastTimer = null;
  function showToast(message, duration = 2200) {
    const root = document.getElementById("toast-root");
    if (!root) return;
    root.textContent = message;
    root.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => root.classList.remove("show"), duration);
  }
  var STATUS_LABEL = { new: "新词", learning: "学习中", mastered: "已掌握" };
  function fmtCountdown(ms) {
    const s2 = Math.max(0, Math.ceil(ms / 1e3));
    const m = Math.floor(s2 / 60);
    return `${String(m).padStart(2, "0")}:${String(s2 % 60).padStart(2, "0")}`;
  }

  // src/gestures.js
  function swipeIntent(dx, dy, dtMs) {
    if (!Number.isFinite(dx) || !Number.isFinite(dy) || !Number.isFinite(dtMs)) return null;
    if (dtMs < 0 || dtMs > 900) return null;
    const ax = Math.abs(dx);
    const ay = Math.abs(dy);
    if (ax < 48) return null;
    if (ax < ay * 1.4) return null;
    return dx < 0 ? "left" : "right";
  }

  // src/theme.js
  function resolveTheme(pref, systemDark) {
    if (pref === "dark") return "dark";
    if (pref === "system") return systemDark ? "dark" : "light";
    return "light";
  }

  // src/persistence.js
  function result(request) {
    return new Promise((resolve2, reject) => {
      request.onsuccess = () => resolve2(request.result);
      request.onerror = () => reject(request.error);
    });
  }
  async function openSnapshots() {
    const request = indexedDB.open("wordReciter", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("snapshots");
    const db = await result(request);
    db.onversionchange = () => db.close();
    const store = db.transaction("snapshots").objectStore("snapshots");
    const [head, entries] = await Promise.all([result(store.get("head")), result(store.count())]);
    const fresh = entries === 0;
    let slot = head === 0 ? 0 : 1;
    const dirty = [true, true];
    async function read(index) {
      const s2 = db.transaction("snapshots").objectStore("snapshots");
      const [data, words] = await Promise.all([
        result(s2.get("data" + index)),
        result(s2.get("words" + index))
      ]);
      if (data === void 0 && words === void 0) return null;
      return { ...data, words };
    }
    async function load() {
      const raw = fresh ? localStorage.getItem(STORAGE_KEY) : await read(slot);
      if (fresh && raw === null) return { state: null };
      try {
        if (!fresh && head !== 0 && head !== 1) throw new Error("存档索引损坏");
        return { state: readSnapshot(raw) };
      } catch (error) {
        const previous = fresh ? null : await read(1 - slot);
        let fallback = null;
        if (previous) {
          try {
            fallback = readSnapshot(previous);
          } catch {
          }
        }
        return { error, raw, fallback };
      }
    }
    let tail = Promise.resolve();
    function save(state2, catalogChanged = true, recovering = false) {
      const write = async () => {
        if (catalogChanged) dirty.fill(true);
        const next = recovering ? slot : 1 - slot;
        const tx = db.transaction("snapshots", "readwrite");
        const done = new Promise((resolve2, reject) => {
          tx.oncomplete = resolve2;
          tx.onabort = () => reject(tx.error || new Error("存档事务已取消"));
        });
        const s2 = tx.objectStore("snapshots");
        const { words, ...data } = state2;
        try {
          if (recovering && !fresh) {
            s2.put(recovering.raw, "damaged");
          }
          if (dirty[next]) s2.put(words, "words" + next);
          s2.put(data, "data" + next);
          s2.put(next, "head");
        } catch (err) {
          tx.abort();
          await done.catch(() => {
          });
          throw err;
        }
        await done;
        dirty[next] = false;
        slot = next;
      };
      const pending = tail.then(write);
      tail = pending.catch(() => {
      });
      return pending;
    }
    return { load, save };
  }

  // src/recovery.js
  function showRecovery(problem, snapshots2) {
    console.error("读取本地存档失败", problem.error);
    const view = document.getElementById("view");
    view.innerHTML = `<section class="state-card">
    <h2>无法读取学习存档</h2>
    <p>原始数据未被覆盖。请重试，或选择可用的备份。</p>
    <div class="state-actions col">
      <button id="retry-read" class="btn-primary">重新读取</button>
      ${problem.fallback ? '<button id="recover-last" class="btn-soft">恢复上一份存档</button>' : ""}
      ${problem.raw != null ? '<button id="export-raw" class="btn-soft">导出异常原件</button>' : ""}
      ${snapshots2 ? '<label class="btn-soft">导入 JSON 备份<input hidden type="file" id="recover-file" accept=".json"></label>' : ""}
    </div></section>`;
    view.querySelector("#retry-read").onclick = () => location.reload();
    const raw = view.querySelector("#export-raw");
    if (raw) raw.onclick = async () => {
      const text = typeof problem.raw === "string" ? problem.raw : JSON.stringify(problem.raw);
      const res = await exportBackupFile(text, "wordapp-damaged.json");
      if (!res.ok) showToast(res.message || "导出失败");
    };
    async function recover(next) {
      if (!window.confirm("确定恢复这份存档？共 " + next.words.length + " 个单词。")) return;
      try {
        await snapshots2.save(next, true, problem);
        location.reload();
      } catch {
        showToast("恢复失败，请检查存储空间后重试");
      }
    }
    const last = view.querySelector("#recover-last");
    if (last) last.onclick = () => recover(problem.fallback);
    const file = view.querySelector("#recover-file");
    if (file) file.onchange = async () => {
      if (!file.files.length) return;
      try {
        await recover(readSnapshot(await file.files[0].text()));
      } catch {
        showToast("无法识别备份文件");
      }
      file.value = "";
    };
  }

  // src/views.js
  function fmtTotal(today, kind, settings) {
    const unlimited = kind === "new" ? settings.dailyNewUnlimited : settings.dailyReviewUnlimited;
    if (unlimited) return "不限";
    return kind === "new" ? today.totalNew : today.totalReview;
  }
  function relativeTag(progress, now) {
    if (!progress || !progress.lastReviewAt) return "复习";
    const days = Math.round((startOfDay(now) - startOfDay(progress.lastReviewAt)) / DAY_MS);
    if (days <= 0) return "今天学过";
    if (days === 1) return "昨天学过";
    return `${days} 天前学过`;
  }
  function renderTabbar(ui2) {
    const tabs = [
      { screen: "learn", icon: "book", label: "学习" },
      { screen: "decks", icon: "layers", label: "词库" },
      { screen: "stats", icon: "chart", label: "统计" },
      { screen: "settings", icon: "settings", label: "设置" }
    ];
    return tabs.map(
      (t) => `<button class="tab ${ui2.screen === t.screen ? "active" : ""}" data-action="nav" data-screen="${t.screen}">
        ${icon(t.icon)}<span>${t.label}</span></button>`
    ).join("");
  }
  function renderExample(word) {
    if (!word.example) return "";
    const zh = exampleZh(word);
    return `<div class="example"><span class="example-tag">例句</span><span lang="en">${escapeHtml(word.example)}</span>
    ${zh ? `<div class="example-zh" lang="zh-CN">${escapeHtml(zh)}</div>` : ""}</div>`;
  }
  function learnCard(state2, item, now, flipped) {
    const word = state2.words.find((w) => w.id === item.wordId);
    if (!word) return "";
    const p = state2.progress[word.id];
    const tag = item.drill ? "高频遗忘专项" : item.added && !item.counted ? "自由练习" : item.verify ? "延迟复测" : item.retry ? "组内重学" : item.type === "new" ? "新词" : relativeTag(p, now);
    const meaning = word.meaning || "（暂无释义，可在词库中补全）";
    return `
  <div class="card-stage">
    <div id="card" class="card ${flipped ? "flipped" : ""}">
      <div class="card-inner">
        <div class="card-face card-front">
          <div class="card-top">
            <span class="due-tag">${escapeHtml(tag)}</span>
            ${item.retry || !item.counted ? "" : `<button class="easy-btn" data-action="easy" data-qid="${item.qid}">标记为太简单</button>`}
          </div>
          <div class="front-main">
            <div class="word-main">${escapeHtml(word.word)}</div>
            <div class="phonetic-row">
              <span class="phonetic">${escapeHtml(word.phonetic || "—")}</span>
              <button class="speak-btn" data-action="speak" data-text="${escapeHtml(word.word)}" aria-label="发音">${icon("speaker")}</button>
            </div>
          </div>
          <div class="card-hint">
            <div class="hint-main">尝试回想释义</div>
            <div class="hint-sub">点击空白处查看提示</div>
          </div>
        </div>
        <div class="card-face card-back">
          <div class="card-top">
            <span class="due-tag">${escapeHtml(tag)}</span>
            ${item.retry || !item.counted ? "" : `<button class="easy-btn" data-action="easy" data-qid="${item.qid}">标记为太简单</button>`}
          </div>
          <div class="back-main">
            <div class="word-small-row">
              <span class="word-small">${escapeHtml(word.word)}</span>
              <button class="speak-btn small" data-action="speak" data-text="${escapeHtml(word.word)}" aria-label="发音">${icon("speaker")}</button>
            </div>
            ${word.phonetic ? `<div class="phonetic">${escapeHtml(word.phonetic)}</div>` : ""}
            <div class="meaning">${escapeHtml(meaning)}</div>
            <div class="word-extra">
              <div class="extra-row"><span class="extra-label">近义词</span><span class="extra-value">${escapeHtml(word.synonyms || "暂无")}</span></div>
              <div class="extra-row"><span class="extra-label">词形</span><span class="extra-value">${escapeHtml(word.forms || "暂无")}</span></div>
            </div>
            ${renderExample(word)}
          </div>
          <div class="back-hint">点击空白处返回</div>
        </div>
      </div>
    </div>
  </div>`;
  }
  function learnStatsBar(state2) {
    const t = state2.today;
    const s2 = state2.settings;
    return `
  <div class="stats-bar${canUndo(state2) ? " has-undo" : ""}">
    <div class="stat-cell"><span>今日复习</span><b>${t.doneReview}/${fmtTotal(t, "review", s2)}</b></div>
    <div class="stat-cell"><span>今日新词</span><b>${t.doneNew}/${fmtTotal(t, "new", s2)}</b></div>
    <div class="stat-cell"><span>学习时间</span><b id="stat-time">${Math.floor((t.seconds || 0) / 60)} min</b></div>
    ${canUndo(state2) ? '<button class="undo-btn" type="button" data-action="undo-answer" aria-label="撤销上次作答">撤销</button>' : ""}
    <button class="stat-cell stat-reset" type="button" data-action="open-restart" aria-label="重新开始学习"><span>重新开始</span><b>${icon("restart")}</b></button>
  </div>`;
  }
  function holdCard(state2, word) {
    const meaning = word.meaning || "（暂无释义，可在词库中补全）";
    return `
  <div class="card-stage">
    <div id="card" class="card flipped hold-card">
      <div class="card-inner">
        <div class="card-face card-back">
          <div class="card-top">
            <span class="due-tag">不认识 · 稍后再学</span>
          </div>
          <div class="back-main">
            <div class="word-small-row">
              <span class="word-small">${escapeHtml(word.word)}</span>
              <button class="speak-btn small" data-action="speak" data-text="${escapeHtml(word.word)}" aria-label="发音">${icon("speaker")}</button>
            </div>
            ${word.phonetic ? `<div class="phonetic">${escapeHtml(word.phonetic)}</div>` : ""}
            <div class="meaning">${escapeHtml(meaning)}</div>
            <div class="word-extra">
              <div class="extra-row"><span class="extra-label">近义词</span><span class="extra-value">${escapeHtml(word.synonyms || "暂无")}</span></div>
              <div class="extra-row"><span class="extra-label">词形</span><span class="extra-value">${escapeHtml(word.forms || "暂无")}</span></div>
            </div>
            ${renderExample(word)}
          </div>
        </div>
      </div>
    </div>
  </div>`;
  }
  function peekCard(word, idx, total) {
    const meaning = word.meaning || "（暂无释义，可在词库中补全）";
    const isLatest = idx === total - 1;
    return `
  <div class="card-stage">
    <div id="card" class="card flipped peek-card">
      <div class="card-inner">
        <div class="card-face card-back">
          <div class="card-top">
            <span class="due-tag">${isLatest ? "回看 · 上一个单词" : "回看 · 更早的单词"}</span>
            <span class="peek-count">往回第 ${total - idx} / ${total}</span>
          </div>
          <div class="back-main">
            <div class="word-small-row">
              <span class="word-small">${escapeHtml(word.word)}</span>
              <button class="speak-btn small" data-action="speak" data-text="${escapeHtml(word.word)}" aria-label="发音">${icon("speaker")}</button>
            </div>
            ${word.phonetic ? `<div class="phonetic">${escapeHtml(word.phonetic)}</div>` : ""}
            <div class="meaning">${escapeHtml(meaning)}</div>
            <div class="word-extra">
              <div class="extra-row"><span class="extra-label">近义词</span><span class="extra-value">${escapeHtml(word.synonyms || "暂无")}</span></div>
              <div class="extra-row"><span class="extra-label">词形</span><span class="extra-value">${escapeHtml(word.forms || "暂无")}</span></div>
            </div>
            ${renderExample(word)}
          </div>
          <div class="back-hint">正在回看，不会改变学习进度</div>
        </div>
      </div>
    </div>
  </div>`;
  }
  function swipeHint(ui2) {
    return ui2.history && ui2.history.length ? `<p class="swipe-hint">右滑可回看上一个单词</p>` : "";
  }
  function groupWordIds(today, group) {
    const ids = [];
    for (const it of today && today.queue || []) {
      if (it && it.group === group && !ids.includes(it.wordId)) ids.push(it.wordId);
    }
    return ids;
  }
  function renderGroupSummary(state2, ui2, group) {
    const words = groupWordIds(state2.today, group).map((id) => state2.words.find((w) => w.id === id)).filter(Boolean);
    const hasNext = (state2.today.queue || []).some(
      (it) => it && !it.done && Number.isFinite(it.group) && it.group > group && !it.verify
    );
    const masked = !!ui2.summaryMasked;
    const rows = words.map((w) => {
      const meaning = (w.meaning || "暂无释义").replace(/\n/g, "；");
      return `
      <div class="summary-row">
        <div class="summary-info">
          <div class="summary-word">${escapeHtml(w.word)}</div>
          <div class="summary-meaning${masked ? " masked" : ""}">${escapeHtml(meaning)}</div>
        </div>
        <button class="summary-speak" data-action="speak" data-text="${escapeHtml(w.word)}" aria-label="发音">${icon("speaker")}</button>
      </div>`;
    }).join("");
    return `
  <div class="summary-page">
    <div class="summary-head">
      <div class="summary-title">单词小结</div>
      <div class="summary-head-actions">
        <button class="summary-mask-btn" data-action="open-restart">重新开始</button>
        <button class="summary-mask-btn" data-action="toggle-summary-mask">${masked ? "显示释义" : "遮挡设置"}</button>
      </div>
    </div>
    ${canUndo(state2) ? '<button class="undo-btn" type="button" data-action="undo-answer">撤销上次作答</button>' : ""}
    <div class="summary-list">${rows}</div>
    <div class="summary-footer">
      <button class="btn-primary full summary-next" data-action="next-group">${hasNext ? "下一组" : state2.today.queue.some((it) => it.verify && !it.done) ? "继续复测" : "完成学习"}</button>
    </div>
  </div>`;
  }
  function renderLearn(state2, ui2, ctx) {
    const now = ctx.now;
    const t = state2.today;
    const deck = activeDeck(state2);
    const item = ctx.item;
    const settings = state2.settings;
    if (t.summaryGroup == null && ui2.peek && Array.isArray(ui2.history) && ui2.history.length) {
      const raw = Number(ui2.peek.index);
      const idx = Number.isFinite(raw) ? Math.max(0, Math.min(ui2.history.length - 1, Math.floor(raw))) : ui2.history.length - 1;
      const peekWord = state2.words.find((w) => w.id === ui2.history[idx]);
      if (peekWord) {
        return `<div class="learn-page peek-page">${learnStatsBar(state2)}${peekCard(peekWord, idx, ui2.history.length)}
        <button class="btn-primary full peek-back-btn" data-action="back-to-learning">返回继续学习</button>
        <p class="reveal-tip">右滑查看更早的单词 · 左滑回到当前学习</p>
      </div>`;
      }
    }
    if (ui2.hold) {
      const holdWord = state2.words.find((w) => w.id === ui2.hold.wordId);
      if (holdWord) {
        return `<div class="learn-page">${learnStatsBar(state2)}${holdCard(state2, holdWord)}
        <button class="btn-primary full next-card-btn" data-action="next-card">下一个</button>
        <p class="reveal-tip">${ui2.hold.practice ? "本组末尾再练一次，自由练习不计入统计" : "本组末尾再学，答对后约 10 分钟复测，跨日则明天复习"}</p>
        ${swipeHint(ui2)}
      </div>`;
      }
    }
    if (t.summaryGroup != null) {
      return `<div class="learn-page summary-learn">${renderGroupSummary(state2, ui2, t.summaryGroup)}</div>`;
    }
    let body = "";
    if (item) {
      const reveal = ui2.reveal && ui2.reveal.qid === item.qid ? ui2.reveal : null;
      body = `${learnCard(state2, item, now, ctx.flipped || Boolean(reveal))}
      <div class="answer-row">
        <button class="btn-unknown${reveal && reveal.choice === "unknown" ? " chosen" : ""}" data-action="answer" data-value="unknown" data-qid="${item.qid}">不认识</button>
        <button class="btn-know${reveal && reveal.choice === "know" ? " chosen" : ""}" data-action="answer" data-value="know" data-qid="${item.qid}">我认识</button>
      </div>
      ${reveal ? `<p class="reveal-tip">释义和例句已显示：先确认自己是否真的认识，再点下面的按钮（点错可改选）</p>` : ""}
      ${swipeHint(ui2)}`;
    } else {
      const pending = pendingItems(t);
      if (pending.length) {
        const nextAt = nextRetryAt(t);
        body = `
      <div class="state-card">
        <div class="state-emoji">⏳</div>
        <h2>稍等片刻再来</h2>
        <p>还有 <b>${pending.length}</b> 个词待复测，下一次将在<br><b id="wait-countdown" class="countdown">${fmtCountdown((nextAt || now) - now)}</b> 后重新出现</p>
        <div class="state-actions col">
          ${continueControls(state2, now)}
          <button class="btn-soft" data-action="drop-retries">跳过本次复测，明天复习</button>
          <button class="btn-ghost" data-action="nav" data-screen="decks">去词库管理</button>
        </div>
        <p class="tiny">可以先离开，稍后回到学习页继续</p>
      </div>`;
      } else if (!deck || deckStatusCounts(state2, deck.id).total === 0) {
        body = `
      <div class="state-card">
        <div class="state-emoji">📚</div>
        <h2>${deck ? "当前词库还是空的" : "还没有词库"}</h2>
        <p>${deck ? "添加几个单词，或者粘贴 / 导入一份词表开始吧。" : "先新建一个词库，或导入一份词表。"}</p>
        <div class="state-actions col">
          <button class="btn-primary" data-action="open-add">添加 / 导入单词</button>
          <button class="btn-soft" data-action="nav" data-screen="decks">去词库管理</button>
        </div>
      </div>`;
      } else if (t.studied.length > 0 || t.doneNew > 0 || t.doneReview > 0) {
        body = `
      <div class="state-card complete">
        <div class="state-emoji">🎉</div>
        <h2>今日任务完成</h2>
        <p class="complete-deck">${escapeHtml(deck.name)}</p>
        <div class="complete-stats">
          <div><span>今日复习</span><b>${t.doneReview}<small>/${fmtTotal(t, "review", settings)}</small></b></div>
          <div><span>今日新词</span><b>${t.doneNew}<small>/${fmtTotal(t, "new", settings)}</small></b></div>
          <div><span>学习时间</span><b>${Math.floor((t.seconds || 0) / 60)}<small> min</small></b></div>
        </div>
        <div class="state-actions col">
          ${continueControls(state2, now)}
          <button class="btn-soft" data-action="nav" data-screen="decks">去词库管理</button>
        </div>
      </div>`;
      } else {
        body = `
      <div class="state-card">
        <div class="state-emoji">🌿</div>
        <h2>今天没有需要学习的单词</h2>
        <p>可能今日新词 / 复习数量设为 0，或者当前词库没有到期需要复习的单词。</p>
        <div class="state-actions col">
          ${continueControls(state2, now)}
          <button class="btn-soft" data-action="open-plan">调整今日计划</button>
          <button class="btn-soft" data-action="nav" data-screen="decks">去词库管理</button>
        </div>
      </div>`;
      }
    }
    return `<div class="learn-page">${learnStatsBar(state2)}${body}</div>`;
  }
  function renderWordList(state2, ui2) {
    const deck = activeDeck(state2);
    if (!deck) return "";
    const q = (ui2.deckQuery || "").trim().toLowerCase();
    let words = state2.words.filter((w) => w.deckId === deck.id);
    if (ui2.deckStatus && ui2.deckStatus !== "all") {
      if (ui2.deckStatus === "easy") {
        words = words.filter((w) => state2.progress[w.id] && state2.progress[w.id].easy);
      } else {
        words = words.filter((w) => wordStatus(state2.progress[w.id]) === ui2.deckStatus);
      }
    }
    if (ui2.starOnly) words = words.filter((w) => w.starred);
    if (q) {
      words = words.filter(
        (w) => w.word.toLowerCase().includes(q) || (w.meaning || "").toLowerCase().includes(q)
      );
    }
    if (!words.length) {
      return `<div class="list-empty">没有符合条件的单词${q ? `（搜索：“${escapeHtml(ui2.deckQuery)}”）` : ""}</div>`;
    }
    const total = words.length;
    const limit = Math.max(20, Number(ui2.deckLimit) || 60);
    const shown = words.slice(0, limit);
    const more = total > shown.length ? `<button class="btn-soft full load-more-words" data-action="load-more-words">显示更多（还有 ${total - shown.length} 个）</button>` : "";
    return shown.map((w) => {
      const st = wordStatus(state2.progress[w.id]);
      const isEasy = !!(state2.progress[w.id] && state2.progress[w.id].easy);
      const meaning = w.meaning ? escapeHtml(w.meaning.replace(/\n/g, " / ")) : '<span class="pending">待补全释义</span>';
      return `
      <div class="word-row">
        <div class="word-info">
          <div class="word-line">
            <span class="word-text">${escapeHtml(w.word)}</span>
            <span class="status-pill ${st}">${STATUS_LABEL[st]}</span>
            ${isEasy ? '<span class="status-pill easy">太简单</span>' : ""}
          </div>
          <div class="word-sub">${w.phonetic ? `<span class="ph">${escapeHtml(w.phonetic)}</span>` : ""}${meaning}</div>
        </div>
        <div class="word-actions">
          <button class="icon-btn small ${w.starred ? "starred" : ""}" data-action="toggle-star" data-word-id="${w.id}" title="星标">${icon(w.starred ? "starFill" : "star")}</button>
          <button class="icon-btn small" data-action="word-edit" data-word-id="${w.id}" title="编辑">${icon("edit")}</button>
          <button class="icon-btn small danger" data-action="word-delete" data-word-id="${w.id}" title="删除">${icon("trash")}</button>
        </div>
      </div>`;
    }).join("") + more;
  }
  function renderDecks(state2, ui2) {
    if (!state2.decks.length) {
      return `
    <div class="state-card">
      <div class="state-emoji">📚</div>
      <h2>还没有词库</h2>
      <p>新建一个空词库，或者导入一份词表。</p>
      <div class="state-actions col">
        <button class="btn-primary" data-action="deck-new">新建词库</button>
        <button class="btn-soft" data-action="open-import">导入他人词库</button>
        <button class="btn-ghost" data-action="open-add">手动添加单词</button>
      </div>
    </div>`;
    }
    const deck = activeDeck(state2);
    const counts = deckStatusCounts(state2, deck.id);
    const learned = counts.total - counts.new;
    const chips = state2.decks.map(
      (d) => `<button class="deck-chip ${d.id === deck.id ? "active" : ""}" data-action="select-deck" data-deck-id="${d.id}">
        ${d.id === deck.id ? '<span class="chip-dot"></span>' : ""}${escapeHtml(d.name)}<small>${state2.words.filter((w) => w.deckId === d.id).length}</small></button>`
    ).join("");
    const status = ui2.deckStatus || "all";
    const statusChips = [
      ["all", "全部"],
      ["new", "新词"],
      ["learning", "学习中"],
      ["mastered", "已掌握"],
      ["easy", "太简单"]
    ].map(
      ([v, label]) => `<button class="filter-chip ${status === v ? "active" : ""}" data-action="deck-status" data-value="${v}">${label}</button>`
    ).join("");
    return `
  <div class="decks-page">
    <div class="deck-chips">${chips}<button class="deck-chip add-chip" data-action="deck-new">＋ 新建</button></div>
    <div class="deck-toolbar">
      <div class="deck-heading">
        <div class="deck-name">${escapeHtml(deck.name)}</div>
        <div class="deck-meta">共 ${counts.total} 词 · 已学 ${learned}</div>
      </div>
      <div class="deck-stats">
        <div class="deck-stat"><b>${counts.total}</b><span>总词数</span></div>
        <div class="deck-stat"><b>${learned}</b><span>已学</span></div>
        <div class="deck-stat"><b>${counts.learning}</b><span>学习中</span></div>
        <div class="deck-stat"><b>${counts.mastered}</b><span>已掌握</span></div>
        <div class="deck-stat"><b>${counts.easy}</b><span>太简单</span></div>
      </div>
      <div class="deck-actions">
        <button class="deck-action primary" data-action="open-add">＋ 添加</button>
        <button class="deck-action" data-action="open-import">导入词库</button>
        <button class="deck-action" data-action="deck-export" data-deck-id="${deck.id}" ${counts.total ? "" : "disabled"}>导出词库</button>
        <button class="deck-action" data-action="deck-rename" data-deck-id="${deck.id}">重命名</button>
        <button class="deck-action danger" data-action="deck-delete" data-deck-id="${deck.id}">删除</button>
      </div>
      <div class="search-box">
        ${icon("search")}
        <input id="deck-search" type="search" placeholder="搜索单词或释义" value="${escapeHtml(ui2.deckQuery || "")}" autocomplete="off" autocapitalize="off" spellcheck="false">
      </div>
      <div class="filter-row">
        ${statusChips}
        <button class="filter-chip star-chip ${ui2.starOnly ? "active" : ""}" data-action="filter-star">★ 星标</button>
      </div>
    </div>
    <div id="word-list" class="word-list">${renderWordList(state2, ui2)}</div>
  </div>`;
  }
  function importPreviewHtml(state2, ui2) {
    const p = ui2.importPreview;
    if (!p) return "";
    if (p.backup) {
      const data = p.data || {};
      return `
    <div class="preview-card">
      <div class="preview-title">📦 检测到完整备份文件</div>
      <p class="preview-note">包含 ${(data.decks || []).length} 个词库、${(data.words || []).length} 个单词。恢复会<strong>覆盖当前全部数据</strong>。</p>
      <div class="preview-actions">
        <button class="btn-danger" data-action="import-backup">覆盖并恢复备份</button>
        <button class="btn-soft" data-action="import-cancel">取消</button>
      </div>
    </div>`;
    }
    const parsed = p.parsed;
    const words = p.words || [];
    const mappingHtml = parsed && parsed.rows ? `<div class="mapping-grid">${FIELDS.map((f2) => {
      const sel = (v) => `<option value="${v}" ${parsed.mapping[f2] === v ? "selected" : ""}>${v === -1 ? "不使用" : `列 ${v + 1}${parsed.headers && parsed.headers[v] ? " · " + escapeHtml(parsed.headers[v]) : ""}`}</option>`;
      const opts = [];
      if (f2 !== "word") opts.push(sel(-1));
      for (let i = 0; i < parsed.columns; i++) opts.push(sel(i));
      return `<label class="mapping-item"><span>${FIELD_LABELS[f2]}</span><select data-change="mapping" data-field="${f2}">${opts.join("")}</select></label>`;
    }).join("")}</div>` : "";
    const rows8 = words.slice(0, 8);
    const isShared = !!p.sharedDeck || p.format === "deck";
    const previewTable = rows8.length ? `<div class="table-wrap"><table class="preview-table">
        <thead><tr><th>单词</th><th>音标</th><th>释义</th><th>例句</th></tr></thead>
        <tbody>${rows8.map(
      (w) => `<tr><td><b>${escapeHtml(w.word)}</b></td><td>${escapeHtml(w.phonetic || "—")}</td><td>${escapeHtml(w.meaning || "（待补全）")}</td><td>${escapeHtml(w.example || "—")}<br>${escapeHtml(exampleZh(w))}</td></tr>`
    ).join("")}</tbody>
      </table></div>` : "";
    const summary = `共 ${p.totalRows != null ? p.totalRows : words.length + (p.duplicates || 0) + (p.emptySkipped || 0)} 行，去重后 <b>${words.length}</b> 条${p.duplicates ? `，重复 ${p.duplicates} 条` : ""}${p.emptySkipped ? `，跳过空行 ${p.emptySkipped}` : ""}`;
    return `
  <div class="preview-card">
    <div class="preview-title">${isShared ? "🎁 他人分享的词库" : "导入预览"}</div>
    ${isShared ? '<p class="preview-note">将作为新词库导入，只包含词库内容（不含对方的学习进度）；你现有的词库和学习进度不受影响。</p>' : ""}
    <label class="field-label">新词库名称</label>
    <input id="import-deck-name" class="text-input" type="text" maxlength="40" value="${escapeHtml(ui2.importDeckName || "")}" placeholder="给新词库起个名字">
    ${mappingHtml}
    <div class="preview-summary">${summary}</div>
    ${previewTable}
    ${rows8.length ? `<div class="tiny">仅预览前 ${rows8.length} 条</div>` : '<div class="list-empty">没有可导入的单词</div>'}
    <div class="preview-actions">
      <button class="btn-primary" data-action="import-confirm" ${words.length ? "" : "disabled"}>存为新词库（${words.length} 词）</button>
      <button class="btn-soft" data-action="import-cancel">放弃</button>
    </div>
  </div>`;
  }
  function renderImportPreview(state2, ui2) {
    return importPreviewHtml(state2, ui2);
  }
  function renderAdd(state2, ui2) {
    const tab = ui2.addTab || "manual";
    const tabs = [
      ["manual", "手动添加", "keyboard"],
      ["paste", "粘贴文本", "clipboard"],
      ["file", "文件导入", "file"]
    ].map(
      ([v, label, ic]) => `<button class="add-tab ${tab === v ? "active" : ""}" data-action="add-tab" data-value="${v}">${icon(ic)}<span>${label}</span></button>`
    ).join("");
    let content = "";
    if (tab === "manual") {
      const draft = ui2.manualDraft || { word: "", phonetic: "", meaning: "", example: "" };
      const deckId = ui2.manualDeckId && state2.decks.some((d) => d.id === ui2.manualDeckId) ? ui2.manualDeckId : state2.settings.activeDeckId || state2.decks[0]?.id || "";
      const options = state2.decks.map((d) => `<option value="${d.id}" ${d.id === deckId ? "selected" : ""}>${escapeHtml(d.name)}</option>`).join("");
      const lookupStatus = ui2.manualLookup && ui2.manualLookup.status ? ui2.manualLookup.status : "";
      content = `
    <div class="form-card">
      ${state2.decks.length ? "" : `<div class="inline-warn">还没有词库，<button class="text-btn" data-action="deck-new">先新建一个词库</button></div>`}
      <label class="field-label">目标词库</label>
      <select id="manual-deck" class="select" data-change="manual-deck" ${state2.decks.length ? "" : "disabled"}>
        ${options || '<option value="">（暂无词库）</option>'}
      </select>
      <label class="field-label">单词 <span class="req">*</span></label>
      <input id="manual-word" class="text-input" type="text" value="${escapeHtml(draft.word)}" placeholder="输入英文单词，自动补全音标和释义" autocomplete="off" autocapitalize="off" spellcheck="false">
      <div id="lookup-status" class="lookup-status ${lookupStatus ? "show" : ""}">${escapeHtml(lookupStatus)}</div>
      <label class="field-label">音标</label>
      <input id="manual-phonetic" class="text-input" type="text" value="${escapeHtml(draft.phonetic)}" placeholder="如 /əˈbændən/，留空可自动补全">
      <label class="field-label">释义</label>
      <textarea id="manual-meaning" class="textarea" rows="3" placeholder="中文释义，留空可自动补全">${escapeHtml(draft.meaning)}</textarea>
      <label class="field-label">例句</label>
      <textarea id="manual-example" class="textarea" rows="2" placeholder="可选">${escapeHtml(draft.example)}</textarea>
      <label class="field-label" for="manual-example-zh">例句翻译</label>
      <textarea id="manual-example-zh" class="textarea" rows="2" placeholder="可选，填写中文译文">${escapeHtml(draft.exampleZh || "")}</textarea>
      <div class="form-actions">
        <button class="btn-primary full" data-action="manual-save">${icon("plus")} 保存并添加下一个</button>
      </div>
      <p class="tiny">保存后会清空表单，方便连续添加下一个单词。</p>
    </div>`;
    } else if (tab === "paste") {
      content = `
    <div class="form-card">
      <label class="field-label">粘贴词表</label>
      <textarea id="paste-text" class="textarea import-textarea" placeholder="示例：
abandon	/əˈbændən/	v. 放弃；抛弃	He decided to abandon the plan.
ability	/əˈbɪləti/	n. 能力；才能
也可以每行一个单词；或粘贴 Markdown 表格。">${escapeHtml(ui2.pasteText || "")}</textarea>
      <div class="btn-row">
        <button class="btn-primary" data-action="import-parse">解析并预览</button>
        <button class="btn-soft" data-action="import-clear">清空</button>
      </div>
      <p class="tiny">自动识别 Tab、逗号、分号、竖线分隔与表头；列映射可在预览中调整。</p>
    </div>
    <div id="import-preview">${importPreviewHtml(state2, ui2)}</div>`;
    } else {
      content = `
    <div class="form-card">
      <div class="file-picker-box">
        <div class="file-emoji">📄</div>
        <div>
          <div class="file-title">选择 CSV / TSV / TXT / JSON 文件</div>
          <div class="tiny">UTF-8 编码。JSON 支持单词数组、{ name, words }、他人分享的词库文件或完整备份文件。</div>
        </div>
        <label class="btn-soft file-btn">选择文件<input type="file" id="import-file" accept=".csv,.tsv,.txt,.json,application/json,text/plain" hidden></label>
      </div>
      ${ui2.importFileName ? `<p class="tiny">已选择：${escapeHtml(ui2.importFileName)}</p>` : ""}
    </div>
    <div id="import-preview">${importPreviewHtml(state2, ui2)}</div>`;
    }
    return `<div class="add-page">
    <div class="add-head">
      <button class="add-back" data-action="nav" data-screen="decks">${icon("back")}<span>返回词库</span></button>
      <div class="add-title">添加 / 导入单词</div>
    </div>
    <div class="add-tabs">${tabs}</div>${content}</div>`;
  }
  function renderStats(state2, ui2, ctx) {
    const deck = activeDeck(state2);
    const counts = deck ? deckStatusCounts(state2, deck.id) : { total: 0, new: 0, learning: 0, mastered: 0, easy: 0 };
    const learned = counts.total - counts.new;
    const forecast = forecast7(state2, ctx.now);
    const max = Math.max(1, ...forecast.map((f2) => f2.count));
    const bars = forecast.map(
      (f2) => `<div class="bar-col">
        <div class="bar-count">${f2.count}</div>
        <div class="bar-track"><div class="bar-fill" style="height:${f2.count ? Math.max(6, Math.round(f2.count / max * 100)) : 0}%"></div></div>
        <div class="bar-label">${f2.label}</div>
      </div>`
    ).join("");
    const today = state2.today;
    return `
  <div class="stats-page">
    <div class="stat-grid">
      <div class="mini-card"><span>词库总词数</span><b>${counts.total}</b><small>${deck ? escapeHtml(deck.name) : "未选择词库"}</small></div>
      <div class="mini-card"><span>已学</span><b>${learned}</b><small>作过答的单词</small></div>
      <div class="mini-card"><span>已掌握</span><b>${counts.mastered}</b><small>间隔 ≥ 21 天或毕业</small></div>
      <div class="mini-card"><span>累计作答</span><b>${state2.stats.totalAnswered || 0}</b><small>所有词库合计</small></div>
      <div class="mini-card"><span>连续学习天数</span><b>${state2.stats.streakDays || 0}<em> 天</em></b><small>保持每日学习</small></div>
      <div class="mini-card"><span>本词库今日用时</span><b>${Math.floor((today.seconds || 0) / 60)}<em> 分钟</em></b><small>学习页停留计时</small></div>
    </div>
    ${renderRecall(state2, ctx.now, deck)}
    <div class="chart-card">
      <h3>未来 7 天待复习量 <small>${deck ? escapeHtml(deck.name) : ""}</small></h3>
      <div class="bars">${bars}</div>
      <p class="tiny">第 1 天含今日到期与逾期单词；柱高为相对数量。</p>
    </div>
  </div>`;
  }
  function renderSettings(state2, ui2) {
    const s2 = state2.settings;
    const t = state2.today;
    const themeKey = s2.theme === "dark" || s2.theme === "system" ? s2.theme : "light";
    const themeOptions = [
      ["light", "sun", "浅色"],
      ["dark", "moon", "深色"],
      ["system", "auto", "跟随系统"]
    ].map(
      ([v, ic, label]) => `<button class="theme-option ${themeKey === v ? "active" : ""}" type="button" data-action="set-theme" data-theme-value="${v}">${icon(ic)}<span>${label}</span></button>`
    ).join("");
    return `
  <div class="settings-page">
    <div class="setting-card">
      <h3>外观主题</h3>
      <div class="theme-options">${themeOptions}</div>
      <p class="tiny">浅色与深色主题立即生效；选择“跟随系统”会随手机的深色模式自动切换。</p>
    </div>
    <div class="setting-card">
      <h3>今日计划</h3>
      <div class="plan-row">
        <label for="set-new">每日新词数</label>
        <div class="plan-input">
          <input id="set-new" class="num-input" type="number" min="0" step="1" inputmode="numeric" data-setting="dailyNew" value="${s2.dailyNew}" ${s2.dailyNewUnlimited ? "disabled" : ""}>
          <label class="check"><input type="checkbox" data-setting="dailyNewUnlimited" ${s2.dailyNewUnlimited ? "checked" : ""}><span>不限</span></label>
        </div>
      </div>
      <div class="plan-row">
        <label for="set-review">每日复习数</label>
        <div class="plan-input">
          <input id="set-review" class="num-input" type="number" min="0" step="1" inputmode="numeric" data-setting="dailyReview" value="${s2.dailyReview}" ${s2.dailyReviewUnlimited ? "disabled" : ""}>
          <label class="check"><input type="checkbox" data-setting="dailyReviewUnlimited" ${s2.dailyReviewUnlimited ? "checked" : ""}><span>不限</span></label>
        </div>
      </div>
      <div class="plan-row">
        <label for="set-group">每组单词数</label>
        <div class="plan-input">
          <input id="set-group" class="num-input" type="number" min="1" max="100" step="1" inputmode="numeric" data-setting="groupSize" value="${s2.groupSize}">
        </div>
      </div>
      <p class="tiny">修改后立即按新数量重排今日队列，已学进度不会丢失；0 表示今天不做该类。</p>
      <div class="debug-line tiny">今日：复习 ${t.doneReview}/${s2.dailyReviewUnlimited ? "不限" : t.totalReview} · 新词 ${t.doneNew}/${s2.dailyNewUnlimited ? "不限" : t.totalNew}</div>
    </div>

    <div class="setting-card">
      <h3>每日提醒</h3>
      <div class="plan-row">
        <label for="set-reminder-on">开启每日提醒</label>
        <label class="switch"><input id="set-reminder-on" type="checkbox" data-setting="reminderOn" ${s2.reminderOn ? "checked" : ""}><span class="slider"></span></label>
      </div>
      <div class="plan-row">
        <label for="set-reminder-time">提醒时间</label>
        <input id="set-reminder-time" class="time-input" type="time" data-setting="reminderTime" value="${escapeHtml(s2.reminderTime)}" ${s2.reminderOn ? "" : "disabled"}>
      </div>
      <div id="reminder-status" class="tiny reminder-status">${escapeHtml(ui2.reminderStatus || "")}</div>
      <div class="btn-row">
        <button class="btn-soft" data-action="fix-reminder">检查 / 修复提醒</button>
      </div>
      <p class="tiny">本地通知，不依赖服务器；Android 13+ 首次开启会请求通知权限。若提醒经常不准时：请在系统设置中允许本应用通知、允许“闹钟和提醒”（精确闹钟），并关闭本应用的电池优化 / 省电限制，允许后台运行与自启动。</p>
    </div>

    <div class="setting-card">
      <h3>今日队列</h3>
      <p class="tiny">每日数量对各词库分别生效。重建只清空当前词库的今日任务和计数。</p>
      <div class="btn-row">
        <button class="btn-soft" data-action="rebuild-today">重建今日队列</button>
        <button class="btn-soft" data-action="advance-reviews">提前复习已学词</button>
      </div>
      <p class="tiny">「提前复习已学词」会把已学单词（含今天刚学的）直接排进今天的复习队列，用来提前练复习。</p>
    </div>

    <div class="setting-card">
      <h3>数据与备份</h3>
      <div class="btn-row">
        <button class="btn-soft" data-action="export-backup">导出完整备份</button>
        <button class="btn-soft" data-action="restore-backup">恢复备份</button>
      </div>
      <input type="file" id="restore-file" accept=".json,application/json" hidden>
      <p class="tiny">完整备份包含所有词库、进度、设置、统计和学习队列。同日接着学，跨日按当天计划排词。恢复会覆盖本机数据。</p>
    </div>

    <div class="setting-card about">
      <h3>关于</h3>
      <p class="tiny">背单词 v2.0.1 · 单机离线可用 · 数据仅保存在本机</p>
      <p class="tiny">离线词表来自 ECDICT（MIT 许可）；例句来自有道词典公开接口并在构建期打包；在线查词兜底来自 dictionaryapi.dev。</p>
    </div>
  </div>`;
  }
  function renderSearchResults(state2, ui2) {
    const deck = activeDeck(state2);
    if (!deck) return '<div class="list-empty">还没有词库</div>';
    const q = (ui2.searchQuery || "").trim().toLowerCase();
    if (!q) return '<div class="list-empty">输入单词或中文释义搜索当前词库</div>';
    const words = state2.words.filter(
      (w) => w.deckId === deck.id && (w.word.toLowerCase().includes(q) || (w.meaning || "").toLowerCase().includes(q))
    ).slice(0, 30);
    if (!words.length) return '<div class="list-empty">没有找到匹配的单词</div>';
    return words.map(
      (w) => `<button class="search-row" data-action="search-result" data-word-id="${w.id}">
        <span class="search-word">${escapeHtml(w.word)}</span>
        <span class="search-meaning">${escapeHtml((w.meaning || "待补全").replace(/\n/g, " / "))}</span>
      </button>`
    ).join("");
  }
  function planFields(s2) {
    return `
    <div class="plan-row">
      <label>每日新词数</label>
      <div class="plan-input">
        <input id="plan-new" class="num-input" type="number" min="0" step="1" inputmode="numeric" value="${s2.dailyNew}">
        <label class="check"><input type="checkbox" id="plan-new-unlimited" ${s2.dailyNewUnlimited ? "checked" : ""}><span>不限</span></label>
      </div>
    </div>
    <div class="plan-row">
      <label>每日复习数</label>
      <div class="plan-input">
        <input id="plan-review" class="num-input" type="number" min="0" step="1" inputmode="numeric" value="${s2.dailyReview}">
        <label class="check"><input type="checkbox" id="plan-review-unlimited" ${s2.dailyReviewUnlimited ? "checked" : ""}><span>不限</span></label>
      </div>
    </div>
    <div class="plan-row">
      <label>每组单词数</label>
      <div class="plan-input">
        <input id="plan-group" class="num-input" type="number" min="1" max="100" step="1" inputmode="numeric" value="${s2.groupSize}">
      </div>
    </div>
    <p class="tiny">修改后当天队列立即按新数字重排，已学进度不丢；支持 0 与“不限”。每组学完会先展示本组单词小结。</p>`;
  }
  function renderModal(state2, ui2) {
    const m = ui2.modal;
    if (!m) return "";
    const s2 = state2.settings;
    let inner = "";
    let cls = "";
    if (m.type === "onboarding") {
      cls = "onboarding";
      inner = `
      <div class="onboard-emoji">📖</div>
      <h2>欢迎使用背单词</h2>
      <p class="modal-desc">先定下每天的小目标吧，之后随时可以在「今日计划」里修改。</p>
      <div class="plan-row"><label for="ob-new">每日新词数</label>
        <div class="plan-input"><input id="ob-new" class="num-input" type="number" min="0" step="1" value="${s2.dailyNew}"><label class="check"><input type="checkbox" id="ob-new-unlimited"><span>不限</span></label></div></div>
      <div class="plan-row"><label for="ob-review">每日复习数</label>
        <div class="plan-input"><input id="ob-review" class="num-input" type="number" min="0" step="1" value="${s2.dailyReview}"><label class="check"><input type="checkbox" id="ob-review-unlimited"><span>不限</span></label></div></div>
      <div class="plan-row"><label for="ob-group">每组单词数</label>
        <div class="plan-input"><input id="ob-group" class="num-input" type="number" min="1" max="100" step="1" value="${s2.groupSize}"></div></div>
      <p class="tiny">默认新词 20 / 复习 80 / 每组 10 个。0 表示今天不做该类；勾选“不限”则不限制数量。</p>
      <button class="btn-primary full" data-action="onboarding-confirm">开始学习</button>`;
    } else if (m.type === "plan") {
      inner = `
      <div class="modal-head"><h3>✨ 今日计划</h3><button class="modal-x" data-action="close-modal" aria-label="关闭">✕</button></div>
      ${planFields(s2)}
      <div class="advance-row">
        <button class="btn-soft full" data-action="advance-reviews">提前复习已学词</button>
        <p class="tiny">把已学单词（含今天刚学的）提前排进今天的复习队列，今日计数与学习进度保留。</p>
      </div>
      <div class="modal-actions">
        <button class="btn-soft" data-action="close-modal">取消</button>
        <button class="btn-primary" data-action="plan-save">保存并重排</button>
      </div>`;
    } else if (m.type === "restart") {
      const decks = Array.isArray(state2.decks) ? state2.decks : [];
      const activeId = state2.settings.activeDeckId || decks[0] && decks[0].id;
      const deckOptions = decks.map(
        (d) => `<option value="${escapeHtml(d.id)}" ${d.id === activeId ? "selected" : ""}>${escapeHtml(d.name)}</option>`
      ).join("");
      inner = `
      <div class="modal-head"><h3>重新开始学习</h3><button class="modal-x" data-action="close-modal" aria-label="关闭">✕</button></div>
      <p class="modal-desc">当前学习进行到哪里都可以重新开始，请选择范围：</p>
      <div class="restart-options">
        <button class="restart-option" data-action="restart-today">
          <span class="restart-option-title">重新开始今天的学习</span>
          <span class="restart-option-desc">仅撤回当前词库今天的作答、计数和学习时长。</span>
        </button>
        <div class="restart-option restart-deck-option">
          <span class="restart-option-title">清空单个词库的学习进度</span>
          <span class="restart-option-desc">只把所选词库的单词变回新词并扣除对应作答统计，其他词库不受影响；词库、单词和收藏保留。</span>
          <div class="restart-deck-row">
            <select id="restart-deck" class="text-input restart-deck-select" aria-label="选择要清空进度的词库" ${decks.length ? "" : "disabled"}>${deckOptions}</select>
            <button class="btn-soft restart-deck-btn" data-action="restart-deck" type="button" ${decks.length ? "" : "disabled"}>清空该词库进度</button>
          </div>
        </div>
        <button class="restart-option danger" data-action="restart-all">
          <span class="restart-option-title">清空全部学习进度，从头开始</span>
          <span class="restart-option-desc">所有词库的单词都变回新词，累计作答和连续学习天数清零。词库、单词、收藏和设置保留。</span>
        </button>
      </div>
      <div class="modal-actions">
        <button class="btn-soft full" data-action="close-modal">取消</button>
      </div>`;
    } else if (m.type === "search") {
      inner = `
      <div class="modal-head"><h3>搜索单词</h3><button class="modal-x" data-action="close-modal" aria-label="关闭">✕</button></div>
      <input id="search-input" class="text-input" type="search" placeholder="搜索当前词库的单词或释义" value="${escapeHtml(ui2.searchQuery || "")}" autocomplete="off" autocapitalize="off" spellcheck="false">
      <div id="search-results" class="search-results">${renderSearchResults(state2, ui2)}</div>`;
    } else if (m.type === "deck-name") {
      inner = `
      <div class="modal-head"><h3>${m.mode === "rename" ? "重命名词库" : "新建词库"}</h3><button class="modal-x" data-action="close-modal" aria-label="关闭">✕</button></div>
      <label class="field-label">词库名称</label>
      <input id="deck-name-input" class="text-input" type="text" maxlength="40" value="${escapeHtml(m.value || "")}" placeholder="例如：考研核心词">
      <div class="modal-actions">
        <button class="btn-soft" data-action="close-modal">取消</button>
        <button class="btn-primary" data-action="deck-name-save">确定</button>
      </div>`;
    } else if (m.type === "word-edit") {
      const w = state2.words.find((x) => x.id === m.wordId);
      if (!w) return "";
      cls = "word-modal";
      inner = `
      <div class="modal-head"><h3>编辑单词</h3><button class="modal-x" data-action="close-modal" aria-label="关闭">✕</button></div>
      <label class="field-label">单词 <span class="req">*</span></label>
      <input id="we-word" class="text-input" type="text" value="${escapeHtml(w.word)}" autocomplete="off" autocapitalize="off" spellcheck="false">
      <label class="field-label">音标</label>
      <input id="we-phonetic" class="text-input" type="text" value="${escapeHtml(w.phonetic || "")}">
      <label class="field-label">释义</label>
      <textarea id="we-meaning" class="textarea" rows="3">${escapeHtml(w.meaning || "")}</textarea>
      <label class="field-label">例句</label>
      <textarea id="we-example" class="textarea" rows="2">${escapeHtml(w.example || "")}</textarea>
      <label class="field-label" for="we-example-zh">例句翻译</label>
      <textarea id="we-example-zh" class="textarea" rows="2">${escapeHtml(exampleZh(w))}</textarea>
      <label class="check starred-check"><input type="checkbox" id="we-starred" ${w.starred ? "checked" : ""}><span>星标收藏</span></label>
      <div class="modal-actions">
        <button class="btn-soft" data-action="close-modal">取消</button>
        <button class="btn-primary" data-action="word-save">保存</button>
      </div>`;
    } else {
      return "";
    }
    return `<div class="modal-backdrop" data-action="close-modal-backdrop"><div class="modal ${cls}" role="dialog" aria-modal="true">${inner}</div></div>`;
  }
  function continueControls(state2, now) {
    const group = nextStudyGroup(state2, now);
    if (!group.length) return "";
    const reviews = group.filter((it) => it.type === "review").length;
    const fresh = group.length - reviews;
    const plan = [
      reviews ? `复习 ${reviews} 个` : "",
      fresh ? `新词 ${fresh} 个` : ""
    ].filter(Boolean).join(" · ");
    const hint = group[0].counted ? `今日加学 · ${plan}` : `自由练习 ${group.length} 个词，复习日期和统计不变`;
    return `<button class="btn-primary" data-action="continue-study">继续学习</button>
    <div class="tiny">${hint}</div>`;
  }
  function renderRecall(state2, now, deck) {
    const { today, total, frequent, categories } = recallStats(state2, now);
    const drill = state2.today.drill;
    function score({ hits, attempts }) {
      if (!attempts) return "<span>—</span>";
      return `<b>${Math.round(100 * hits / attempts)}%</b><small>${hits} / ${attempts}</small>`;
    }
    const metric = (label, result2) => {
      const percent = result2.attempts ? Math.round(100 * result2.hits / result2.attempts) : 0;
      return `<div class="recall-metric">
      <span>${label}</span>
      <b>${result2.attempts ? percent + "%" : "—"}</b>
      <div class="recall-track"><div style="width:${percent}%"></div></div>
      <small>${result2.attempts ? `答对 ${result2.hits} / ${result2.attempts} 次` : "暂无首次作答"}</small>
    </div>`;
    };
    const rows = frequent.slice(0, 10).map(({ word, days }) => `
    <div class="forgotten-row">
      <div><b>${escapeHtml(word.word)}</b><span>${escapeHtml(word.meaning || "暂无释义")}</span></div>
      <strong>${days} 天</strong>
      <button class="summary-speak" data-action="speak" data-text="${escapeHtml(word.word)}" aria-label="朗读 ${escapeHtml(word.word)}">${icon("speaker")}</button>
    </div>`).join("");
    return `<section class="chart-card recall-card">
      <h3>首次回忆正确率 <small>${escapeHtml(deck?.name || "")}</small></h3>
      <div class="recall-grid">${metric("今日", today)}${metric("累计", total)}</div>
      <table class="recall-breakdown">
        <thead><tr><th>分类</th><th>今日</th><th>累计</th></tr></thead>
        <tbody>
          <tr><th>新词认识率</th><td>${score(categories.new.today)}</td><td>${score(categories.new.total)}</td></tr>
          <tr><th>复习正确率</th><td>${score(categories.review.today)}</td><td>${score(categories.review.total)}</td></tr>
        </tbody>
      </table>
      <p class="tiny">每词每天只计首次新学或到期复习。「我认识」和「太简单」算答对。分类从 v2.0.5 开始记录。</p>
    </section>
    <section class="chart-card recall-card">
      <h3>高频遗忘单词 <small>${frequent.length > 10 ? "前 10 个" : "当前词库"}</small></h3>
      ${frequent.length || drill ? `<button class="btn-primary full drill-start" data-action="start-drill">${drill ? "继续专项复习" : "开始专项复习"} · ${drill?.ids.length || frequent.length} 词</button>` : ""}
      ${rows || '<p class="tiny">还没有在两个不同日期忘记的复习词。</p>'}
      <p class="tiny">按到期复习首次答错的天数排序，至少 2 天上榜。专项练习不计入正确率。</p>
    </section>`;
  }
  function renderDrill(state2, ui2, now) {
    const drill = state2.today.drill;
    const undo = ui2.drillUndo ? '<button class="undo-btn" data-action="drill-undo">撤销</button>' : "";
    const back = '<button class="btn-soft" data-action="nav" data-screen="stats">返回统计</button>';
    if (!drill) {
      return `<div class="learn-page"><section class="state-card">
      <h2>专项复习完成</h2><p>本轮已练完 ${ui2.drillUndo?.total || 0} 个词</p>
      <div class="state-actions col">${back}${undo}</div></section></div>`;
    }
    const wordId = drill.ids[0];
    const item = { wordId, drill: true, counted: false };
    const id = escapeHtml(wordId);
    return `<div class="learn-page">
    <div class="drill-head">${back}<b>剩余 ${drill.ids.length} / ${drill.total}</b>${undo}</div>
    ${learnCard(state2, item, now, ui2.flipped)}
    ${ui2.flipped ? `<div class="answer-row">
      <button class="btn-unknown" data-action="drill-again" data-id="${id}">再练一次</button>
      <button class="btn-know" data-action="drill-known" data-id="${id}">记住了</button></div>` : '<button class="btn-primary full" data-action="drill-flip">查看释义</button>'}
    <p class="reveal-tip">答错的词排到本轮末尾，正常复习计划不变</p>
  </div>`;
  }

  // src/main.js
  var state = null;
  var systemThemeMedia = null;
  var appliedTheme = null;
  var lastViewHtml = "";
  var lastTabbarHtml = "";
  var lastModalHtml = null;
  var wordListFrame = 0;
  var searchFrame = 0;
  var ui = {
    screen: "learn",
    deckQuery: "",
    deckStatus: "all",
    starOnly: false,
    addTab: "manual",
    manualDeckId: null,
    manualDraft: { word: "", phonetic: "", meaning: "", example: "", exampleZh: "" },
    manualLookup: { status: "", word: "", source: "" },
    pasteText: "",
    importPreview: null,
    importDeckName: "",
    importFileName: "",
    modal: null,
    searchQuery: "",
    reminderStatus: "",
    lastReminderSyncAt: 0,
    currentQid: null,
    flipped: false,
    reveal: null,
    lookupTimer: null,
    lookupSeq: 0,
    lastScreen: "learn",
    hold: null,
    summaryMasked: false,
    deckLimit: 60,
    history: [],
    peek: null
  };
  var snapshots;
  var saveTicket = 0;
  var beforeAnswer = null;
  var restoring = false;
  async function saveState(current, catalogChanged = true) {
    if (restoring) return false;
    const ticket = ++saveTicket;
    const warning = document.getElementById("save-warning");
    try {
      await snapshots.save(current, catalogChanged);
      if (ticket === saveTicket) warning.hidden = true;
      return true;
    } catch (error) {
      console.error("保存失败", error);
      if (ticket === saveTicket) warning.hidden = false;
      return false;
    }
  }
  async function boot() {
    let loaded;
    try {
      snapshots = await openSnapshots();
      loaded = await snapshots.load();
    } catch (error) {
      showRecovery({ error });
      return;
    }
    if (loaded.error) return showRecovery(loaded, snapshots);
    state = loaded.state;
    if (!state) {
      state = createDefaultState();
      seedSampleDeck(state, sample_deck_default);
    } else {
      syncSampleDeck(state, sample_deck_default);
    }
    const now = Date.now();
    resumeDay(state, now);
    saveState(state);
    systemThemeMedia = typeof window.matchMedia === "function" ? window.matchMedia("(prefers-color-scheme: dark)") : null;
    if (systemThemeMedia) {
      const onSystemTheme = () => {
        if (state.settings.theme === "system") applyTheme();
      };
      if (typeof systemThemeMedia.addEventListener === "function") systemThemeMedia.addEventListener("change", onSystemTheme);
      else if (typeof systemThemeMedia.addListener === "function") systemThemeMedia.addListener(onSystemTheme);
    }
    applyTheme();
    if (!state.settings.onboarded) ui.modal = { type: "onboarding" };
    render();
    setInterval(tick, 1e3);
    document.addEventListener("visibilitychange", onVisibility);
    void initReminders({ silent: true });
  }
  function applyTheme() {
    if (!state) return;
    const sysDark = !!(systemThemeMedia && systemThemeMedia.matches);
    const theme = resolveTheme(state.settings.theme, sysDark);
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.style.colorScheme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "dark" ? "#0c140f" : "#e9f5ec");
    if (theme !== appliedTheme) {
      appliedTheme = theme;
      syncStatusBar(theme === "dark");
    }
  }
  function syncCurrentItem(now) {
    if (ui.screen !== "learn") return null;
    const item = pickNextItem(state.today, now, ui.currentQid);
    if (item && item.qid !== ui.currentQid) {
      ui.currentQid = item.qid;
      if (!ui.hold) {
        ui.flipped = false;
        ui.reveal = null;
      }
    }
    return item;
  }
  function render(force = false) {
    if (force) lastViewHtml = "";
    applyTheme();
    const now = Date.now();
    if (ui.screen !== "learn") ui.reveal = null;
    const prevDate = state.today ? state.today.date : null;
    ensureToday(state, now);
    if (prevDate && prevDate !== state.today.date) {
      rebuildQueue(state, now);
      ui.currentQid = null;
      ui.flipped = false;
      ui.reveal = null;
      ui.hold = null;
      clearLearnHistory();
    }
    if (!Array.isArray(ui.history)) ui.history = [];
    const activeDeckId = state.settings.activeDeckId;
    ui.history = ui.history.filter((id) => {
      const w = state.words.find((x) => x.id === id);
      return !!w && w.deckId === activeDeckId;
    });
    if (ui.peek) {
      const idx = Number(ui.peek.index);
      if (!Number.isInteger(idx) || idx < 0 || idx >= ui.history.length) ui.peek = null;
    }
    if (ui.screen === "drill" && ui.drillDay !== state.today) {
      ui.screen = "stats";
      ui.drillUndo = null;
    }
    if (ui.screen === "learn") syncCurrentItem(now);
    if (ui.screen === "learn" && ui.hold && !state.words.some((w) => w.id === ui.hold.wordId)) {
      ui.hold = null;
    }
    const view = document.getElementById("view");
    const item = ui.screen === "learn" ? pickNextItem(state.today, now, ui.currentQid) : null;
    if (ui.screen === "learn") {
      if (ui.hold) ensureWordDetails(ui.hold.wordId);
      else if (state.today.summaryGroup == null && item) ensureWordDetails(item.wordId);
    }
    let html = "";
    if (ui.screen === "learn") html = renderLearn(state, ui, { now, item, flipped: ui.flipped });
    else if (ui.screen === "drill") {
      if (state.today.drill) ensureWordDetails(state.today.drill.ids[0]);
      html = renderDrill(state, ui, now);
    } else if (ui.screen === "decks") html = renderDecks(state, ui);
    else if (ui.screen === "add") html = renderAdd(state, ui);
    else if (ui.screen === "stats") html = renderStats(state, ui, { now });
    else if (ui.screen === "settings") html = renderSettings(state, ui);
    if (html !== lastViewHtml) {
      view.innerHTML = html;
      lastViewHtml = html;
    }
    if (ui.lastScreen !== ui.screen) {
      view.scrollTop = 0;
      window.scrollTo(0, 0);
      ui.lastScreen = ui.screen;
    }
    const tabbar = document.getElementById("tabbar");
    const tabHtml = renderTabbar(ui);
    if (tabHtml !== lastTabbarHtml) {
      tabbar.innerHTML = tabHtml;
      lastTabbarHtml = tabHtml;
    }
    tabbar.style.display = ui.screen === "add" ? "none" : "";
    renderModal2();
  }
  function renderModal2() {
    const root = document.getElementById("modal-root");
    const html = renderModal(state, ui);
    if (html !== lastModalHtml) {
      root.innerHTML = html;
      lastModalHtml = html;
    }
    if (ui.modal) {
      document.body.classList.add("modal-open");
    } else {
      document.body.classList.remove("modal-open");
    }
  }
  function focusLater(id, select = false) {
    setTimeout(() => {
      const el = document.getElementById(id);
      if (!el) return;
      el.focus();
      if (select && el.select) el.select();
    }, 60);
  }
  function tick() {
    if (!state || restoring) return;
    const now = Date.now();
    if (!state.today || state.today.date !== dayStr(now)) {
      const prev = state.today ? state.today.date : null;
      ensureToday(state, now);
      rebuildQueue(state, now);
      saveState(state);
      ui.currentQid = null;
      ui.flipped = false;
      ui.reveal = null;
      ui.hold = null;
      render();
      return;
    }
    if (ui.screen === "learn" && document.visibilityState === "visible" && state.today.summaryGroup == null && !ui.hold && !ui.modal) {
      const item = pickNextItem(state.today, now, ui.currentQid);
      if (item) {
        if (ui.currentQid !== item.qid) {
          ui.currentQid = item.qid;
          ui.flipped = false;
          render();
          return;
        }
        addSeconds(state, now, 1);
        const timeEl = document.getElementById("stat-time");
        if (timeEl) timeEl.textContent = `${Math.floor((state.today.seconds || 0) / 60)} min`;
        if (state.today.seconds % 15 === 0) saveState(state, false);
      } else {
        const waitEl = document.getElementById("wait-countdown");
        if (waitEl) {
          const nextAt = nextRetryAt(state.today);
          if (nextAt != null) {
            if (nextAt <= now) {
              ui.currentQid = null;
              render();
            } else {
              waitEl.textContent = fmtCountdown(nextAt - now);
            }
          }
        }
      }
    }
  }
  function onVisibility() {
    if (!state) return;
    if (document.visibilityState !== "visible") {
      saveState(state, false);
      return;
    }
    const now = Date.now();
    const prev = state.today ? state.today.date : null;
    ensureToday(state, now);
    if (prev !== state.today.date) {
      rebuildQueue(state, now);
      ui.currentQid = null;
      ui.flipped = false;
      ui.reveal = null;
      ui.hold = null;
      clearLearnHistory();
      saveState(state);
      render();
    }
    if (state.settings.reminderOn && isNative() && Date.now() - (ui.lastReminderSyncAt || 0) > 6 * 3600 * 1e3) {
      void initReminders({ silent: true });
    }
  }
  function defaultImportDeckName() {
    const d = /* @__PURE__ */ new Date();
    return `导入词库 ${d.getMonth() + 1}-${d.getDate()}`;
  }
  function updateWordListDom() {
    const el = document.getElementById("word-list");
    if (el) el.innerHTML = renderWordList(state, ui);
  }
  function scheduleWordListUpdate() {
    if (wordListFrame) return;
    wordListFrame = requestAnimationFrame(() => {
      wordListFrame = 0;
      updateWordListDom();
    });
  }
  function scheduleSearchResultsUpdate() {
    if (searchFrame) return;
    searchFrame = requestAnimationFrame(() => {
      searchFrame = 0;
      const resEl = document.getElementById("search-results");
      if (resEl) resEl.innerHTML = renderSearchResults(state, ui);
    });
  }
  function updateLookupStatusDom() {
    const el = document.getElementById("lookup-status");
    if (!el) return;
    const s2 = ui.manualLookup.status || "";
    el.textContent = s2;
    el.classList.toggle("show", !!s2);
  }
  function updateReminderStatusDom() {
    const el = document.getElementById("reminder-status");
    if (el) el.textContent = ui.reminderStatus || "";
  }
  function focusWordInput() {
    setTimeout(() => {
      const el = document.getElementById("manual-word");
      if (el) el.focus();
    }, 40);
  }
  function finishAnswer(action, qid) {
    const now = Date.now();
    const res = answerCard(state, Number(qid), action, now);
    if (!res.ok) {
      showToast(res.error || "操作失败");
      return;
    }
    beforeAnswer = { history: ui.history.slice(), qid: res.item.qid };
    if (!res.item.verify) maybeMarkGroupSummary(res.item.group);
    saveState(state, false);
    if (res.item.early && action === "easy") showToast("已记录提前复习，原复习日期不变");
    else if (action === "easy" && res.word) showToast(`「${res.word.word}」已标记为太简单，之后会降低复习频率`);
    pushHistory(res.item && res.item.wordId);
    ui.currentQid = null;
    ui.flipped = false;
    ui.reveal = null;
    ui.hold = null;
    render();
  }
  function maybeMarkGroupSummary(group) {
    if (!state || !state.today || !Number.isFinite(group)) return;
    if (groupComplete(state.today, group)) state.today.summaryGroup = group;
  }
  function handleAnswer(action, qid) {
    const q = Number(qid);
    if (action === "unknown") {
      const now = Date.now();
      const res = answerCard(state, q, "unknown", now);
      if (!res.ok) {
        showToast(res.error || "操作失败");
        return;
      }
      beforeAnswer = { history: ui.history.slice(), qid: res.item.qid };
      saveState(state, false);
      ui.hold = { wordId: res.item.wordId, group: res.item.group, practice: res.item.added && !res.item.counted };
      ui.currentQid = null;
      ui.flipped = false;
      ui.reveal = null;
      render();
      return;
    }
    if (!ui.reveal || ui.reveal.qid !== q) {
      ui.reveal = { qid: q, choice: action };
      ui.flipped = true;
      render();
      return;
    }
    finishAnswer(action, q);
  }
  function handleNextCard() {
    const hold = ui.hold;
    ui.hold = null;
    ui.flipped = false;
    ui.reveal = null;
    if (hold) {
      pushHistory(hold.wordId);
      maybeMarkGroupSummary(hold.group);
    }
    saveState(state, false);
    ui.currentQid = null;
    render();
  }
  function pushHistory(wordId) {
    if (!wordId) return;
    if (!Array.isArray(ui.history)) ui.history = [];
    if (ui.history[ui.history.length - 1] === wordId) return;
    ui.history.push(wordId);
    if (ui.history.length > 100) ui.history.splice(0, ui.history.length - 100);
  }
  function clearLearnHistory() {
    ui.history = [];
    ui.peek = null;
  }
  function showPreviousWord() {
    if (!Array.isArray(ui.history) || !ui.history.length) {
      showToast("还没有上一个单词");
      return;
    }
    if (ui.peek) {
      if (ui.peek.index > 0) {
        ui.peek = { index: ui.peek.index - 1 };
        render();
      } else {
        showToast("已经是最早的单词了");
      }
      return;
    }
    ui.peek = { index: ui.history.length - 1 };
    render();
  }
  function movePeekForward() {
    if (!ui.peek) return;
    if (ui.peek.index < ui.history.length - 1) {
      ui.peek = { index: ui.peek.index + 1 };
    } else {
      ui.peek = null;
    }
    render();
  }
  function backToLearning() {
    if (!ui.peek) return;
    ui.peek = null;
    render();
  }
  function handleLearnSwipe(intent) {
    if (intent === "right") {
      showPreviousWord();
    } else if (intent === "left") {
      if (ui.peek) movePeekForward();
      else showToast("已经是当前单词了");
    }
  }
  var formsTried = /* @__PURE__ */ new Set();
  var synTried = /* @__PURE__ */ new Set();
  var exampleTried = /* @__PURE__ */ new Set();
  function ensureWordDetails(wordId) {
    if (!state) return;
    const word = state.words.find((w) => w.id === wordId);
    if (!word) return;
    const key = String(word.word || "").trim().toLowerCase();
    if (!key) return;
    if (!word.forms && !formsTried.has(key)) {
      formsTried.add(key);
      lookupOffline(word.word).then((hit) => {
        if (!hit || !hit.forms) return;
        const target = state && state.words.find((w) => w.id === wordId);
        if (!target || target.forms) return;
        target.forms = hit.forms;
        saveState(state);
        if (ui.screen === "learn") render();
      }).catch(() => {
      });
    }
    if (!word.synonyms && !synTried.has(key)) {
      synTried.add(key);
      lookupSynonyms(word.word, word.meaning).then((syns) => {
        if (!syns) return;
        const target = state && state.words.find((w) => w.id === wordId);
        if (!target || target.synonyms) return;
        target.synonyms = syns;
        saveState(state);
        if (ui.screen === "learn") render();
      }).catch(() => {
      });
    }
    if (!word.example && !exampleTried.has(wordId)) {
      exampleTried.add(wordId);
      lookupExample(word.word, word.meaning).then((ex) => {
        if (!ex) return;
        const target = state && state.words.find((w) => w.id === wordId);
        if (!target || target.example || target.word.trim().toLowerCase() !== key) return;
        target.example = ex;
        saveState(state);
        if (ui.screen === "learn") render();
      }).catch(() => {
      });
    }
  }
  function handleEasy(qid) {
    finishAnswer("easy", qid);
  }
  function readLimitInputs(newId, newUnlimId, reviewId, reviewUnlimId) {
    const newUnlim = !!document.getElementById(newUnlimId)?.checked;
    const reviewUnlim = !!document.getElementById(reviewUnlimId)?.checked;
    const rawNew = String(document.getElementById(newId)?.value ?? "").trim();
    const rawReview = String(document.getElementById(reviewId)?.value ?? "").trim();
    const parse = (raw) => {
      if (raw === "") return 0;
      const n = Number(raw);
      if (!Number.isFinite(n) || n < 0 || Math.floor(n) !== n) return NaN;
      return n;
    };
    const dailyNew = parse(rawNew);
    const dailyReview = parse(rawReview);
    if (Number.isNaN(dailyNew) || Number.isNaN(dailyReview)) {
      showToast("请输入 0 或正整数");
      return null;
    }
    return { dailyNew, dailyNewUnlimited: newUnlim, dailyReview, dailyReviewUnlimited: reviewUnlim };
  }
  function applyPlan(values, { closeModal = true, message = "已按新计划重排今日队列" } = {}) {
    Object.assign(state.settings, values);
    rebuildQueue(state, Date.now());
    saveState(state);
    ui.currentQid = null;
    ui.flipped = false;
    ui.reveal = null;
    ui.hold = null;
    clearLearnHistory();
    if (closeModal) {
      ui.modal = null;
      renderModal2();
    }
    render();
    showToast(message);
  }
  function handleOnboardingConfirm() {
    const vals = readLimitInputs("ob-new", "ob-new-unlimited", "ob-review", "ob-review-unlimited");
    if (!vals) return;
    const groupSize = readGroupSizeValue("ob-group");
    if (groupSize == null) {
      showToast("每组单词数请输入 1–100 的整数");
      return;
    }
    state.settings.dailyNew = vals.dailyNew;
    state.settings.dailyNewUnlimited = vals.dailyNewUnlimited;
    state.settings.dailyReview = vals.dailyReview;
    state.settings.dailyReviewUnlimited = vals.dailyReviewUnlimited;
    state.settings.groupSize = groupSize;
    state.settings.onboarded = true;
    rebuildQueue(state, Date.now());
    saveState(state);
    ui.modal = null;
    clearLearnHistory();
    renderModal2();
    render();
    initReminders();
  }
  function handlePlanSave() {
    const vals = readLimitInputs("plan-new", "plan-new-unlimited", "plan-review", "plan-review-unlimited");
    if (!vals) return;
    const groupSize = readGroupSizeValue("plan-group");
    if (groupSize == null) {
      showToast("每组单词数请输入 1–100 的整数");
      return;
    }
    vals.groupSize = groupSize;
    applyPlan(vals);
  }
  function readGroupSizeValue(id) {
    const raw = String(document.getElementById(id)?.value ?? "").trim();
    const n = raw === "" ? NaN : Number(raw);
    if (!Number.isFinite(n) || !Number.isInteger(n) || n < 1 || n > 100) return null;
    return n;
  }
  async function handleSettingChange(el) {
    const key = el.dataset.setting;
    const now = Date.now();
    if (key === "dailyNew" || key === "dailyReview") {
      const raw = String(el.value ?? "").trim();
      const n = raw === "" ? 0 : Number(raw);
      if (!Number.isFinite(n) || n < 0 || Math.floor(n) !== n) {
        showToast("请输入 0 或正整数");
        render(true);
        return;
      }
      state.settings[key] = n;
      rebuildQueue(state, now);
      saveState(state);
      render();
      showToast("已按新数量重排今日队列");
    } else if (key === "dailyNewUnlimited" || key === "dailyReviewUnlimited") {
      state.settings[key] = !!el.checked;
      rebuildQueue(state, now);
      saveState(state);
      render();
      showToast("今日队列已重排");
    } else if (key === "groupSize") {
      const raw = String(el.value ?? "").trim();
      const n = raw === "" ? NaN : Number(raw);
      if (!Number.isFinite(n) || !Number.isInteger(n) || n < 1 || n > 100) {
        showToast("每组单词数请输入 1–100 的整数");
        render(true);
        return;
      }
      state.settings.groupSize = n;
      rebuildQueue(state, now);
      saveState(state);
      ui.currentQid = null;
      ui.flipped = false;
      ui.reveal = null;
      ui.hold = null;
      render();
      showToast("已按新的每组数量重排今日队列");
    } else if (key === "reminderOn") {
      state.settings.reminderOn = !!el.checked;
      saveState(state);
      render();
      const res = await syncDailyReminder(state.settings, { promptExact: true });
      ui.lastReminderSyncAt = Date.now();
      ui.reminderStatus = res.message;
      updateReminderStatusDom();
      if (!res.ok) showToast(res.message, 3400);
      else if (res.exact === false) showToast(res.message, 4200);
    } else if (key === "reminderTime") {
      if (!/^\d{2}:\d{2}$/.test(el.value || "")) {
        render(true);
        return;
      }
      state.settings.reminderTime = el.value;
      saveState(state);
      const res = await syncDailyReminder(state.settings, { promptExact: true });
      ui.lastReminderSyncAt = Date.now();
      ui.reminderStatus = res.message;
      updateReminderStatusDom();
      if (!res.ok) showToast(res.message, 3400);
      else if (res.exact === false) showToast(res.message, 4200);
    }
  }
  async function initReminders(options = {}) {
    if (!state.settings.reminderOn) return;
    const res = await syncDailyReminder(state.settings, { promptExact: !!options.promptExact });
    ui.lastReminderSyncAt = Date.now();
    ui.reminderStatus = res.message;
    updateReminderStatusDom();
    if (!res.ok && isNative() && options.silent === false) showToast(res.message, 3200);
  }
  function switchDeck(deckId) {
    if (!state.decks.some((d) => d.id === deckId)) return;
    if (state.settings.activeDeckId === deckId) return;
    state.settings.activeDeckId = deckId;
    resumeDay(state, Date.now());
    saveState(state);
    ui.currentQid = null;
    ui.flipped = false;
    ui.reveal = null;
    ui.hold = null;
    clearLearnHistory();
    ui.deckQuery = "";
    ui.deckStatus = "all";
    ui.starOnly = false;
    ui.deckLimit = 60;
    render();
  }
  function handleDeckDelete(deckId) {
    const deck = state.decks.find((d) => d.id === deckId);
    if (!deck) return;
    const count = state.words.filter((w) => w.deckId === deckId).length;
    if (!window.confirm(`删除词库「${deck.name}」？
其中的 ${count} 个单词及学习进度也会被删除。`)) return;
    deleteDeck(state, deckId);
    resumeDay(state, Date.now());
    saveState(state);
    ui.currentQid = null;
    ui.flipped = false;
    ui.reveal = null;
    ui.hold = null;
    clearLearnHistory();
    ui.deckLimit = 60;
    render();
    showToast("词库已删除");
  }
  function openDeckNameModal(mode, deckId) {
    const deck = deckId ? state.decks.find((d) => d.id === deckId) : null;
    ui.modal = { type: "deck-name", mode, deckId: deckId || null, value: deck ? deck.name : "" };
    renderModal2();
    focusLater("deck-name-input", mode === "rename");
  }
  function handleDeckNameSave() {
    const m = ui.modal;
    if (!m || m.type !== "deck-name") return;
    const name = String(document.getElementById("deck-name-input")?.value || "").trim();
    if (!name) {
      showToast("请输入词库名称");
      return;
    }
    if (m.mode === "new") {
      if (state.decks.some((d) => d.name === name)) {
        showToast("已存在同名词库，请换一个名字");
        return;
      }
      const deck = createDeck(state, name);
      if (!state.settings.activeDeckId) state.settings.activeDeckId = deck.id;
      rebuildQueue(state, Date.now());
      saveState(state);
      ui.modal = null;
      renderModal2();
      render();
      showToast(`已新建词库「${name}」`);
    } else {
      if (state.decks.some((d) => d.id !== m.deckId && d.name === name)) {
        showToast("已存在同名词库，请换一个名字");
        return;
      }
      renameDeck(state, m.deckId, name);
      saveState(state);
      ui.modal = null;
      renderModal2();
      render();
      showToast("已重命名词库");
    }
  }
  function handleWordSave() {
    const m = ui.modal;
    if (!m || m.type !== "word-edit") return;
    const word = state.words.find((w) => w.id === m.wordId);
    if (!word) return;
    const value = String(document.getElementById("we-word")?.value || "").trim();
    if (!value) {
      showToast("单词不能为空");
      return;
    }
    const dup = findWordByText(state, word.deckId, value);
    if (dup && dup.id !== word.id) {
      showToast(`词库中已存在「${value}」，请勿重复`);
      return;
    }
    updateWord(state, word.id, {
      word: value,
      phonetic: document.getElementById("we-phonetic")?.value || "",
      meaning: document.getElementById("we-meaning")?.value || "",
      example: document.getElementById("we-example")?.value || "",
      exampleZh: document.getElementById("we-example-zh")?.value || "",
      starred: !!document.getElementById("we-starred")?.checked
    });
    saveState(state);
    ui.modal = null;
    renderModal2();
    render();
    showToast("已保存");
  }
  function handleWordDelete(wordId) {
    const w = state.words.find((x) => x.id === wordId);
    if (!w) return;
    if (!window.confirm(`删除单词「${w.word}」及其学习进度？`)) return;
    deleteWord(state, wordId);
    rebuildQueue(state, Date.now());
    saveState(state);
    ui.currentQid = null;
    ui.flipped = false;
    ui.reveal = null;
    ui.hold = null;
    clearLearnHistory();
    render();
    showToast("已删除单词");
  }
  function handleToggleStar(wordId) {
    const w = state.words.find((x) => x.id === wordId);
    if (!w) return;
    w.starred = !w.starred;
    saveState(state);
    updateWordListDom();
  }
  function updateManualDraftFromDom() {
    const get = (id) => document.getElementById(id);
    if (get("manual-word")) ui.manualDraft.word = get("manual-word").value;
    if (get("manual-phonetic")) ui.manualDraft.phonetic = get("manual-phonetic").value;
    if (get("manual-meaning")) ui.manualDraft.meaning = get("manual-meaning").value;
    if (get("manual-example-zh")) ui.manualDraft.exampleZh = get("manual-example-zh").value;
    if (get("manual-example")) ui.manualDraft.example = get("manual-example").value;
  }
  function scheduleLookup() {
    clearTimeout(ui.lookupTimer);
    const word = ui.manualDraft.word.trim();
    if (word.length < 2) return;
    ui.lookupTimer = setTimeout(() => runLookup(), 550);
  }
  async function runLookup() {
    updateManualDraftFromDom();
    const word = ui.manualDraft.word.trim();
    if (!word) return;
    const seq = ++ui.lookupSeq;
    ui.manualLookup = { status: "🔍 正在查词…", word, source: "" };
    updateLookupStatusDom();
    const res = await lookupWord(word);
    if (seq !== ui.lookupSeq) return;
    if (ui.manualDraft.word.trim() !== word) return;
    if (res) {
      const filled = [];
      if (!ui.manualDraft.phonetic && res.phonetic) {
        ui.manualDraft.phonetic = res.phonetic;
        const el = document.getElementById("manual-phonetic");
        if (el) el.value = res.phonetic;
        filled.push("音标");
      }
      if (!ui.manualDraft.meaning && res.meaning) {
        ui.manualDraft.meaning = res.meaning;
        const el = document.getElementById("manual-meaning");
        if (el) el.value = res.meaning;
        filled.push("释义");
      }
      const srcLabel = res.source === "offline" ? "离线词表" : "在线词典（英英）";
      ui.manualLookup = {
        status: filled.length ? `已从${srcLabel}补全${filled.join("、")}` : `已查词（${srcLabel}），已有内容未覆盖`,
        word,
        source: res.source
      };
    } else {
      ui.manualLookup = { status: "未找到释义，请手动填写", word, source: "" };
    }
    updateLookupStatusDom();
  }
  function handleManualSave() {
    updateManualDraftFromDom();
    const now = Date.now();
    const deckId = document.getElementById("manual-deck")?.value || ui.manualDeckId || state.settings.activeDeckId;
    const deck = state.decks.find((d) => d.id === deckId);
    if (!deck) {
      showToast("请先新建一个词库");
      return;
    }
    const word = ui.manualDraft.word.trim();
    if (!word) {
      showToast("请输入单词");
      focusWordInput();
      return;
    }
    if (findWordByText(state, deckId, word)) {
      showToast(`「${word}」已存在于该词库，已跳过`);
      return;
    }
    const res = addWord(state, deckId, ui.manualDraft);
    if (!res.ok) {
      showToast(res.error || "添加失败");
      return;
    }
    rebuildQueue(state, now);
    saveState(state);
    clearTimeout(ui.lookupTimer);
    ui.lookupSeq += 1;
    ui.manualDraft = { word: "", phonetic: "", meaning: "", example: "", exampleZh: "" };
    ui.manualLookup = { status: "", word: "", source: "" };
    ui.manualDeckId = deckId;
    showToast(`已添加「${word}」到「${deck.name}」`);
    render();
    focusWordInput();
  }
  function handlePasteParse() {
    const text = ui.pasteText || "";
    if (!text.trim()) {
      showToast("请先粘贴词表内容");
      return;
    }
    try {
      const res = parseImportText(text);
      if (res.type === "backup") {
        ui.importPreview = { source: "paste", backup: true, data: res.data };
      } else {
        ui.importPreview = {
          source: "paste",
          format: res.format,
          sharedDeck: !!res.sharedDeck,
          parsed: res.parsed,
          words: res.words,
          duplicates: res.duplicates,
          emptySkipped: res.emptySkipped,
          totalRows: res.totalRows,
          backup: false
        };
        if (!ui.importDeckName) ui.importDeckName = res.deckName || defaultImportDeckName();
      }
      render();
    } catch (e) {
      showToast("解析失败：" + e.message, 3500);
    }
  }
  async function handleImportFile(file) {
    if (!file) return;
    try {
      const text = await file.text();
      const isJson = /\.json$/i.test(file.name);
      let res;
      if (isJson) res = parseJSONImport(text);
      else res = parseImportText(text);
      if (res.type === "backup") {
        ui.importPreview = { source: "file", backup: true, data: res.data };
        ui.importDeckName = "";
        ui.importFileName = file.name;
      } else {
        const baseName = file.name.replace(/\.[^.]+$/, "");
        const totalRows = res.totalRows != null ? res.totalRows : res.words.length + (res.duplicates || 0) + (res.emptySkipped || 0);
        ui.importPreview = {
          source: "file",
          format: res.format || "json",
          sharedDeck: !!res.sharedDeck,
          parsed: res.parsed,
          words: res.words,
          duplicates: res.duplicates,
          emptySkipped: res.emptySkipped,
          totalRows,
          backup: false
        };
        ui.importDeckName = res.name || res.deckName || baseName || defaultImportDeckName();
        ui.importFileName = file.name;
      }
      render();
    } catch (e) {
      showToast("解析失败：" + e.message, 3500);
    }
  }
  async function applyBackupData(data) {
    let ns;
    try {
      ns = restoreFromBackup(data);
    } catch (e) {
      showToast(e.message);
      return;
    }
    if (!window.confirm("恢复备份会覆盖当前全部词库、学习进度和设置，确定继续吗？")) return;
    restoring = true;
    try {
      await snapshots.save(ns);
    } catch {
      showToast("恢复失败，原数据已保留，请检查存储空间");
      return;
    } finally {
      restoring = false;
    }
    state = ns;
    document.getElementById("save-warning").hidden = true;
    ui.modal = null;
    ui.screen = "learn";
    ui.currentQid = null;
    ui.flipped = false;
    clearLearnHistory();
    ui.importPreview = null;
    ui.importDeckName = "";
    ui.importFileName = "";
    ui.pasteText = "";
    ui.deckQuery = "";
    ui.deckStatus = "all";
    ui.starOnly = false;
    ui.hold = null;
    ui.reveal = null;
    ui.deckLimit = 60;
    ui.manualDraft = { word: "", phonetic: "", meaning: "", example: "", exampleZh: "" };
    ui.manualLookup = { status: "", word: "", source: "" };
    render();
    showToast("已恢复备份，词库与学习进度已覆盖");
  }
  async function handleRestoreFile(file) {
    if (!file) return;
    try {
      const text = await file.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch (e) {
        showToast("备份文件不是有效的 JSON", 3e3);
        return;
      }
      applyBackupData(data);
    } catch (e) {
      showToast("读取备份失败：" + e.message, 3e3);
    }
  }
  function handleImportConfirm() {
    const p = ui.importPreview;
    if (!p) return;
    if (p.backup) {
      applyBackupData(p.data);
      return;
    }
    if (!p.words || !p.words.length) {
      showToast("没有可导入的单词");
      return;
    }
    const input = document.getElementById("import-deck-name");
    const name = String((input ? input.value : ui.importDeckName) || "").trim() || defaultImportDeckName();
    const now = Date.now();
    const { deck, added, skipped } = importDeck(state, name, p.words);
    ensureToday(state, now);
    rebuildQueue(state, now);
    saveState(state);
    ui.importPreview = null;
    ui.importDeckName = "";
    ui.importFileName = "";
    ui.pasteText = "";
    ui.manualDeckId = deck.id;
    ui.deckQuery = "";
    ui.deckStatus = "all";
    ui.starOnly = false;
    ui.deckLimit = 60;
    ui.screen = "learn";
    ui.currentQid = null;
    ui.flipped = false;
    ui.reveal = null;
    ui.hold = null;
    showToast(`已创建「${deck.name}」，导入 ${added} 个单词${skipped ? `（重复 ${skipped} 条已跳过）` : ""}`);
    render();
  }
  function handleMappingChange(el) {
    const p = ui.importPreview;
    if (!p || !p.parsed) return;
    const field = el.dataset.field;
    if (!FIELD_LABELS[field]) return;
    const val = Number(el.value);
    if (field === "word" && val === -1) return;
    p.parsed.mapping[field] = val;
    const built = buildWordsFromTable(p.parsed);
    p.words = built.words;
    p.duplicates = built.duplicates;
    p.emptySkipped = built.emptySkipped;
    const previewEl = document.getElementById("import-preview");
    if (previewEl) previewEl.innerHTML = renderImportPreview(state, ui);
  }
  async function handleExportBackup() {
    const text = exportBackupText(state);
    const fileName = `wordapp-backup-${dayStr(Date.now())}.json`;
    const res = await exportBackupFile(text, fileName);
    if (res.ok) showToast("备份已导出");
    else showToast(res.message || "导出失败", 3e3);
  }
  async function handleExportDeck(deckId) {
    const deck = state.decks.find((d) => d.id === deckId);
    if (!deck) {
      showToast("词库不存在");
      return;
    }
    const count = state.words.filter((w) => w.deckId === deck.id).length;
    if (!count) {
      showToast("词库是空的，没有可导出的单词");
      return;
    }
    let text;
    try {
      text = exportDeckText(state, deck.id, Date.now());
    } catch (e) {
      showToast(e.message || "导出失败", 3e3);
      return;
    }
    const safe = String(deck.name || "词库").replace(/[\\/:*?"<>|\s]+/g, "-").replace(/-+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "deck";
    const fileName = `wordapp-deck-${safe}.json`;
    const res = await exportBackupFile(text, fileName, {
      title: `词库：${deck.name}`,
      text: `背单词词库「${deck.name}」（${count} 词）`,
      dialogTitle: "分享 / 导出词库"
    });
    if (res.ok) showToast("词库已导出，可发给朋友导入");
    else showToast(res.message || "导出失败", 3e3);
  }
  function handleAction(actionEl, e) {
    const action = actionEl.dataset.action;
    const now = Date.now();
    switch (action) {
      case "nav": {
        const screen = actionEl.dataset.screen;
        if (!["learn", "decks", "stats", "settings", "add"].includes(screen)) return;
        ui.drillDay = null;
        ui.drillUndo = null;
        ui.screen = screen;
        ui.modal = null;
        ui.currentQid = null;
        ui.flipped = false;
        ui.reveal = null;
        ui.hold = null;
        ui.peek = null;
        if (screen === "decks") ui.deckLimit = 60;
        if (screen === "learn") {
          const prevDate = state.today ? state.today.date : null;
          ensureToday(state, now);
          if (prevDate !== state.today.date) rebuildQueue(state, now);
        }
        render();
        break;
      }
      case "open-plan":
        ui.modal = { type: "plan" };
        renderModal2();
        break;
      case "open-restart":
        ui.modal = { type: "restart" };
        renderModal2();
        break;
      case "open-search":
        ui.modal = { type: "search" };
        ui.searchQuery = "";
        renderModal2();
        focusLater("search-input");
        break;
      case "close-modal":
        ui.modal = null;
        renderModal2();
        break;
      case "close-modal-backdrop":
        if (e.target === actionEl) {
          ui.modal = null;
          renderModal2();
        }
        break;
      case "open-add":
        ui.screen = "add";
        ui.modal = null;
        ui.currentQid = null;
        render();
        break;
      case "open-import":
        ui.screen = "add";
        ui.addTab = "file";
        ui.modal = null;
        ui.currentQid = null;
        ui.importPreview = null;
        ui.importDeckName = "";
        ui.importFileName = "";
        render();
        break;
      case "deck-export":
        handleExportDeck(actionEl.dataset.deckId || state.settings.activeDeckId);
        break;
      case "start-drill":
        if (!startDrill(state, now)) {
          render();
          break;
        }
        ui.drillDay = state.today;
        ui.drillUndo = null;
        ui.flipped = false;
        ui.screen = "drill";
        saveState(state, false);
        render();
        break;
      case "drill-flip":
        ui.flipped = !ui.flipped;
        render();
        break;
      case "drill-known":
      case "drill-again": {
        const before = state.today.drill;
        if (answerDrill(state, actionEl.dataset.id, action === "drill-known", now)) {
          ui.drillUndo = before;
          ui.flipped = false;
          saveState(state, false);
        }
        render();
        break;
      }
      case "drill-undo":
        if (ui.drillDay === state.today && ui.drillUndo) {
          state.today.drill = ui.drillUndo;
          ui.drillUndo = null;
          ui.flipped = false;
          saveState(state, false);
          render();
        }
        break;
      case "retry-save":
        saveState(state).then((ok) => {
          if (ok) showToast("已保存");
        });
        break;
      case "emergency-export":
        handleExportBackup();
        break;
      case "undo-answer":
        if (!undoAnswer(state, now)) {
          showToast("已无法撤销这次作答");
          render();
          break;
        }
        ui.history = beforeAnswer.history;
        ui.currentQid = beforeAnswer.qid;
        ui.peek = ui.hold = ui.reveal = null;
        ui.flipped = false;
        saveState(state, false);
        render();
        showToast("已撤销上次作答");
        break;
      case "answer":
        handleAnswer(actionEl.dataset.value, actionEl.dataset.qid);
        break;
      case "next-card":
        handleNextCard();
        break;
      case "back-to-learning":
        backToLearning();
        break;
      case "next-group":
        state.today.summaryGroup = null;
        saveState(state, false);
        ui.currentQid = null;
        ui.flipped = false;
        ui.reveal = null;
        ui.hold = null;
        render();
        break;
      case "toggle-summary-mask":
        ui.summaryMasked = !ui.summaryMasked;
        render();
        break;
      case "set-theme": {
        const v = actionEl.dataset.themeValue;
        if (v !== "light" && v !== "dark" && v !== "system") break;
        state.settings.theme = v;
        saveState(state);
        applyTheme();
        render();
        showToast(v === "dark" ? "已切换为深色主题" : v === "light" ? "已切换为浅色主题" : "主题已跟随系统");
        break;
      }
      case "load-more-words":
        ui.deckLimit = (Number(ui.deckLimit) || 60) + 100;
        updateWordListDom();
        break;
      case "easy":
        handleEasy(actionEl.dataset.qid);
        break;
      case "speak": {
        const text = actionEl.dataset.text || "";
        speak(text).then((ok) => {
          if (!ok) showToast("当前设备不支持发音");
        });
        break;
      }
      case "continue-study": {
        continueStudy(state, now);
        saveState(state, false);
        ui.currentQid = null;
        ui.flipped = false;
        ui.reveal = null;
        ui.hold = null;
        ui.peek = null;
        render();
        break;
      }
      case "drop-retries":
        dropPendingRetries(state, now);
        saveState(state);
        ui.currentQid = null;
        ui.flipped = false;
        ui.reveal = null;
        ui.hold = null;
        render();
        showToast("好的，今天先到这里");
        break;
      case "select-deck":
        switchDeck(actionEl.dataset.deckId);
        break;
      case "deck-new":
        openDeckNameModal("new", null);
        break;
      case "deck-rename":
        openDeckNameModal("rename", actionEl.dataset.deckId);
        break;
      case "deck-delete":
        handleDeckDelete(actionEl.dataset.deckId);
        break;
      case "deck-name-save":
        handleDeckNameSave();
        break;
      case "deck-status":
        ui.deckStatus = actionEl.dataset.value || "all";
        ui.deckLimit = 60;
        render();
        break;
      case "filter-star":
        ui.starOnly = !ui.starOnly;
        ui.deckLimit = 60;
        render();
        break;
      case "focus-deck-search":
        focusLater("deck-search");
        break;
      case "toggle-star":
        handleToggleStar(actionEl.dataset.wordId);
        break;
      case "word-edit":
        ui.modal = { type: "word-edit", wordId: actionEl.dataset.wordId };
        renderModal2();
        break;
      case "word-save":
        handleWordSave();
        break;
      case "word-delete":
        handleWordDelete(actionEl.dataset.wordId);
        break;
      case "search-result":
        ui.modal = { type: "word-edit", wordId: actionEl.dataset.wordId };
        renderModal2();
        break;
      case "manual-deck":
        ui.manualDeckId = actionEl.value;
        break;
      case "manual-lookup":
        runLookup();
        break;
      case "manual-save":
        handleManualSave();
        break;
      case "add-tab":
        ui.addTab = actionEl.dataset.value || "manual";
        ui.importPreview = null;
        ui.importFileName = "";
        render();
        break;
      case "import-parse":
        handlePasteParse();
        break;
      case "import-clear":
        ui.pasteText = "";
        ui.importPreview = null;
        ui.importDeckName = "";
        ui.importFileName = "";
        render();
        break;
      case "import-confirm":
        handleImportConfirm();
        break;
      case "import-cancel":
        ui.importPreview = null;
        ui.importFileName = "";
        render();
        break;
      case "import-backup":
        if (ui.importPreview && ui.importPreview.backup) applyBackupData(ui.importPreview.data);
        break;
      case "export-backup":
        handleExportBackup();
        break;
      case "fix-reminder": {
        if (!state.settings.reminderOn) {
          showToast("请先开启每日提醒");
          break;
        }
        syncDailyReminder(state.settings, { promptExact: true }).then((res) => {
          ui.lastReminderSyncAt = Date.now();
          ui.reminderStatus = res.message;
          updateReminderStatusDom();
          showToast(res.message, res.ok && res.exact !== false ? 2400 : 4200);
        });
        break;
      }
      case "restore-backup":
        document.getElementById("restore-file")?.click();
        break;
      case "rebuild-today": {
        if (!window.confirm("重建今日队列会清空今日学习计数，并按当前计划重新排队。学习进度不受影响。继续吗？")) break;
        resetToday(state, now);
        saveState(state);
        ui.currentQid = null;
        ui.flipped = false;
        ui.reveal = null;
        ui.hold = null;
        clearLearnHistory();
        render();
        showToast("已重建今日队列");
        break;
      }
      case "restart-today": {
        restartToday(state, now);
        saveState(state);
        ui.modal = null;
        ui.screen = "learn";
        ui.currentQid = null;
        ui.flipped = false;
        ui.reveal = null;
        ui.hold = null;
        clearLearnHistory();
        ui.summaryMasked = false;
        render();
        showToast("今天的学习已重新开始");
        break;
      }
      case "restart-all": {
        if (!window.confirm("确定要清空全部学习进度吗？所有单词都会变回新词，累计作答和连续学习天数清零。词库、单词、收藏和设置会保留。")) break;
        restartAllProgress(state, now);
        saveState(state);
        ui.modal = null;
        ui.screen = "learn";
        ui.currentQid = null;
        ui.flipped = false;
        ui.reveal = null;
        ui.hold = null;
        clearLearnHistory();
        ui.summaryMasked = false;
        render();
        showToast("已清空学习进度，从头开始");
        break;
      }
      case "restart-deck": {
        const sel = document.getElementById("restart-deck");
        const deckId = sel && sel.value || state.settings.activeDeckId;
        const deck = state.decks.find((d) => d.id === deckId);
        if (!deck) {
          showToast("请先选择要清空的词库");
          break;
        }
        if (!window.confirm(`确定要清空「${deck.name}」的学习进度吗？该词库的所有单词会变回新词，对应作答统计一并扣除；词库、单词和收藏会保留。`)) break;
        restartDeckProgress(state, deckId, now);
        saveState(state);
        ui.modal = null;
        ui.screen = "learn";
        ui.currentQid = null;
        ui.flipped = false;
        ui.reveal = null;
        ui.hold = null;
        clearLearnHistory();
        ui.summaryMasked = false;
        ui.deckLimit = 60;
        render();
        showToast(`已清空「${deck.name}」的学习进度`);
        break;
      }
      case "advance-reviews": {
        const n = advanceReviews(state, now);
        if (!n) {
          showToast("还没有可提前复习的已学单词，先学几个新词吧");
          break;
        }
        saveState(state);
        ui.currentQid = null;
        ui.flipped = false;
        ui.reveal = null;
        ui.hold = null;
        clearLearnHistory();
        ui.deckLimit = 60;
        ui.modal = null;
        ui.screen = "learn";
        const queued = state.today.queue.filter((it) => it && !it.done && it.type === "review" && !it.retry).length;
        renderModal2();
        render();
        showToast(queued ? `已提前排入 ${queued} 个复习词` : "今日复习名额已用完，请调高每日复习数");
        break;
      }
      case "plan-save":
        handlePlanSave();
        break;
      case "onboarding-confirm":
        handleOnboardingConfirm();
        break;
      default:
        break;
    }
  }
  document.addEventListener("click", (e) => {
    if (!state || restoring) return;
    const actionEl = e.target.closest ? e.target.closest("[data-action]") : null;
    if (actionEl) {
      handleAction(actionEl, e);
      return;
    }
    const card = e.target.closest ? e.target.closest("#card") : null;
    if (card && !card.classList.contains("peek-card") && !e.target.closest("button") && Date.now() >= suppressCardClickUntil) {
      if (ui.screen === "drill") {
        ui.flipped = !ui.flipped;
        render();
        return;
      }
      card.classList.toggle("flipped");
      ui.flipped = card.classList.contains("flipped");
    }
  });
  var learnSwipe = null;
  var suppressCardClickUntil = 0;
  var SWIPE_IGNORE = "button, a, input, textarea, select";
  document.addEventListener(
    "touchstart",
    (e) => {
      learnSwipe = null;
      if (!state || ui.screen !== "learn") return;
      if (ui.modal || state.today && state.today.summaryGroup != null) return;
      if (!e.touches || e.touches.length !== 1) return;
      const target = e.target;
      const view = document.getElementById("view");
      if (!target || !view || !view.contains(target)) return;
      if (target.closest && target.closest(SWIPE_IGNORE)) return;
      const p = e.touches[0];
      learnSwipe = { x: p.clientX, y: p.clientY, t: Date.now() };
    },
    { passive: true }
  );
  document.addEventListener(
    "touchend",
    (e) => {
      const start = learnSwipe;
      learnSwipe = null;
      if (!start || !state || ui.screen !== "learn") return;
      const c = e.changedTouches && e.changedTouches[0];
      if (!c) return;
      const intent = swipeIntent(c.clientX - start.x, c.clientY - start.y, Date.now() - start.t);
      if (intent) suppressCardClickUntil = Date.now() + 400;
      if (intent) handleLearnSwipe(intent);
    },
    { passive: true }
  );
  document.addEventListener("touchcancel", () => {
    learnSwipe = null;
  });
  document.addEventListener("input", (e) => {
    if (!state) return;
    const el = e.target;
    if (el.id === "deck-search") {
      ui.deckQuery = el.value;
      ui.deckLimit = 60;
      scheduleWordListUpdate();
    } else if (el.id === "search-input") {
      ui.searchQuery = el.value;
      scheduleSearchResultsUpdate();
    } else if (el.id === "manual-word") {
      ui.manualDraft.word = el.value;
      ui.manualLookup = { status: "", word: "", source: "" };
      updateLookupStatusDom();
      scheduleLookup();
    } else if (el.id === "manual-phonetic") {
      ui.manualDraft.phonetic = el.value;
    } else if (el.id === "manual-meaning") {
      ui.manualDraft.meaning = el.value;
    } else if (el.id === "manual-example") {
      ui.manualDraft.example = el.value;
    } else if (el.id === "manual-example-zh") {
      ui.manualDraft.exampleZh = el.value;
    } else if (el.id === "paste-text") {
      ui.pasteText = el.value;
    } else if (el.id === "import-deck-name") {
      ui.importDeckName = el.value;
    }
  });
  document.addEventListener("change", (e) => {
    if (!state) return;
    const el = e.target;
    if (el.id === "import-file") {
      const file = el.files && el.files[0];
      el.value = "";
      handleImportFile(file);
      return;
    }
    if (el.id === "restore-file") {
      const file = el.files && el.files[0];
      el.value = "";
      handleRestoreFile(file);
      return;
    }
    if (el.id === "manual-deck") {
      ui.manualDeckId = el.value;
      return;
    }
    if (el.dataset.change === "mapping") {
      handleMappingChange(el);
      return;
    }
    if (el.dataset.setting) {
      handleSettingChange(el);
    }
  });
  document.addEventListener("keydown", (e) => {
    if (!state) return;
    if (e.key === "Enter") {
      if (e.target.id === "manual-word") {
        e.preventDefault();
        runLookup();
      } else if (e.target.id === "deck-name-input") {
        e.preventDefault();
        handleDeckNameSave();
      } else if (e.target.id === "search-input") {
        e.preventDefault();
      }
    } else if (e.key === "Escape" && ui.modal && ui.modal.type !== "onboarding") {
      ui.modal = null;
      renderModal2();
    }
  });
  globalThis.__wordApp = {
    getState: () => state,
    getUi: () => ui,
    rebuildQueue: () => rebuildQueue(state, Date.now())
  };
  boot();
})();
/*! Bundled license information:

@capacitor/core/dist/index.js:
  (*! Capacitor: https://capacitorjs.com/ - MIT License *)
*/
