const { JSDOM } = require("jsdom");

const MAX_HTML_BYTES = 5 * 1024 * 1024;

class DOMCollection {
  constructor(elements = [], document) {
    this.elements = Array.from(elements);
    this.document = document;
    this.length = this.elements.length;

    this.elements.forEach((element, index) => {
      this[index] = element;
    });
  }

  first() {
    return new DOMCollection(
      this.elements.slice(0, 1),
      this.document
    );
  }

  last() {
    return new DOMCollection(
      this.elements.slice(-1),
      this.document
    );
  }

  eq(index) {
    const position =
      index < 0 ? this.length + index : index;

    return new DOMCollection(
      this.elements.slice(position, position + 1),
      this.document
    );
  }

  attr(name, value) {
    if (value === undefined) {
      const element = this.elements[0];

      return (
        element?.getAttribute?.(name) ??
        undefined
      );
    }

    this.elements.forEach((element) => {
      element.setAttribute?.(name, String(value));
    });

    return this;
  }

  text(value) {
    if (value === undefined) {
      return this.elements
        .map((element) => element.textContent || "")
        .join("");
    }

    this.elements.forEach((element) => {
      element.textContent = String(value);
    });

    return this;
  }

  html() {
    return this.elements[0]?.innerHTML ?? null;
  }

  each(callback) {
    for (let index = 0; index < this.length; index++) {
      const element = this.elements[index];

      const result = callback.call(
        element,
        index,
        element
      );

      if (result === false) break;
    }

    return this;
  }

  filter(callback) {
    const filtered = this.elements.filter(
      (element, index) => {
        if (typeof callback === "string") {
          return element.matches?.(callback) || false;
        }

        return callback.call(
          element,
          index,
          element
        );
      }
    );

    return new DOMCollection(
      filtered,
      this.document
    );
  }

  find(selector) {
    const results = new Set();

    this.elements.forEach((element) => {
      element.querySelectorAll?.(selector)
        .forEach((item) => results.add(item));
    });

    return new DOMCollection(
      results,
      this.document
    );
  }

  clone() {
    return new DOMCollection(
      this.elements.map((element) =>
        element.cloneNode(true)
      ),
      this.document
    );
  }

  remove() {
    this.elements.forEach((element) => {
      element.remove?.();
    });

    return this;
  }

  parents(selector) {
    const results = new Set();

    this.elements.forEach((element) => {
      let parent = element.parentElement;

      while (parent) {
        if (!selector || parent.matches(selector)) {
          results.add(parent);
        }

        parent = parent.parentElement;
      }
    });

    return new DOMCollection(
      results,
      this.document
    );
  }

  parent(selector) {
    const results = new Set();

    this.elements.forEach((element) => {
      const parent = element.parentElement;

      if (
        parent &&
        (!selector || parent.matches(selector))
      ) {
        results.add(parent);
      }
    });

    return new DOMCollection(
      results,
      this.document
    );
  }

  children(selector) {
    const results = new Set();

    this.elements.forEach((element) => {
      Array.from(element.children || [])
        .forEach((child) => {
          if (!selector || child.matches(selector)) {
            results.add(child);
          }
        });
    });

    return new DOMCollection(
      results,
      this.document
    );
  }

  closest(selector) {
    const results = new Set();

    this.elements.forEach((element) => {
      const match = element.closest?.(selector);

      if (match) results.add(match);
    });

    return new DOMCollection(
      results,
      this.document
    );
  }

  is(selector) {
    return this.elements.some(
      (element) => element.matches?.(selector)
    );
  }

  map(callback) {
    const results = this.elements
      .flatMap((element, index) => {
        const result = callback.call(
          element,
          index,
          element
        );

        return result == null ? [] : result;
      });

    return {
      get(index) {
        if (index === undefined) return results;

        return results.at(index);
      },

      toArray() {
        return [...results];
      },
    };
  }

  get(index) {
    if (index === undefined) {
      return [...this.elements];
    }

    return this.elements.at(index);
  }

  toArray() {
    return [...this.elements];
  }

  replaceWith(replacement) {
    const nodes =
      replacement instanceof DOMCollection
        ? replacement.elements
        : [replacement];

    this.elements.forEach((element, index) => {
      const replacements = nodes.map((node) => {
        if (typeof node === "string") {
          return this.document.createTextNode(node);
        }

        return index === 0
          ? node
          : node.cloneNode(true);
      });

      element.replaceWith(...replacements);
    });

    return this;
  }

  append(value) {
    const nodes =
      value instanceof DOMCollection
        ? value.elements
        : [value];

    this.elements.forEach((element) => {
      nodes.forEach((node) => {
        if (typeof node === "string") {
          element.append(
            this.document.createTextNode(node)
          );
        } else {
          element.append(node.cloneNode(true));
        }
      });
    });

    return this;
  }
}

function load(html) {
  if (typeof html !== "string") {
    throw new TypeError(
      "Website HTML must be a string."
    );
  }

  if (
    Buffer.byteLength(html, "utf8") >
    MAX_HTML_BYTES
  ) {
    throw new Error(
      "Website HTML exceeds the allowed size."
    );
  }

  // Scripts and external resource loading
  // are not enabled.
  const dom = new JSDOM(html, {
    contentType: "text/html",
    url: "https://example.invalid/",
  });

  const document = dom.window.document;

  function $(selector) {
    if (!selector) {
      return new DOMCollection([], document);
    }

    if (selector instanceof DOMCollection) {
      return selector;
    }

    if (typeof selector === "string") {
      const input = selector.trim();

      if (
        input.startsWith("<") &&
        input.endsWith(">")
      ) {
        const template =
          document.createElement("template");

        template.innerHTML = input;

        return new DOMCollection(
          template.content.childNodes,
          document
        );
      }

      return new DOMCollection(
        document.querySelectorAll(input),
        document
      );
    }

    if (selector.nodeType) {
      return new DOMCollection(
        [selector],
        document
      );
    }

    if (
      Array.isArray(selector) ||
      typeof selector[Symbol.iterator] === "function"
    ) {
      return new DOMCollection(
        selector,
        document
      );
    }

    return new DOMCollection([], document);
  }

  $.root = () =>
    new DOMCollection([document], document);

  $.close = () => {
    dom.window.close();
  };

  return $;
}

module.exports = {
  load,
  DOMCollection,
  MAX_HTML_BYTES,
};