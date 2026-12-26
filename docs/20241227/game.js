/*
(c) 2024 Scot Watson  All Rights Reserved
THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
*/

const initPageTime = performance.now();
const selfUrl = new URL(self.location);
const redirectUri = new URL("./", selfUrl);

const asyncWindow = new Promise(function (resolve, reject) {
  window.addEventListener("load", function (evt) {
    resolve(evt);
  });
});

const asyncUI = import("./ui.mjs");
const asyncOauth = import("./oauth2.mjs");

(async function () {
  try {
    const modules = await Promise.all( [ asyncWindow, asyncUI, asyncOauth ] );
    await login(modules);
    start(modules);
  } catch (e) {
    console.error(e);
    throw e;
  }
})();

async function login( [ evtWindow, UI, Oauth] ) {
  await Oauth.login(new URL(redirectUri));
}

function start( [ evtWindow, UI, Oauth] ) {
  // Creates a GET Request to the specified endpoint
  function fetchRequestGET(endpoint) {
    return Oauth.fetchRequestWithToken(endpoint, {
      method: "GET",
      headers: [],
      mode: "cors",
      credentials: "same-origin",
      cache: "default",
      redirect: "follow",
      referrer: "about:client",
      referrerPolicy: "",
      integrity: "",
      keepalive: "",
      signal: null,
      priority: "auto",
    });
  }
  // Creates a POST Request to the specified endpoint w/ the specified body
  function fetchRequestPOST(endpoint, body) {
    return Oauth.fetchRequestWithToken(endpoint, {
      method: "POST",
      headers: [],
      mode: "cors",
      body: body,
      credentials: "same-origin",
      cache: "default",
      redirect: "follow",
      referrer: "about:client",
      referrerPolicy: "",
      integrity: "",
      keepalive: "",
      signal: null,
      priority: "auto",
    });
  }
  try {
    // Get initialization info
    const urlSelf = new URL(self.location);
    const urlBase = new URL(urlSelf.searchParams.get("url"));
    const gameId = urlSelf.searchParams.get("gameId");
    const token = urlSelf.searchParams.get("token");
    const urlEndpointGameInfo = new URL("./game/" + gameId + "/info", urlBase.href);
    // Create full window div for full control. Height must be resized by JS.
    document.body.backgroundColor = "black";
    document.body.margin = "0px";
    const divMain = document.createElement("div");
    document.body.appendChild(divMain);
    divMain.style.width = "100%";
    divMain.style.overflow = "hidden hidden";
    window.addEventListener("resize", function (evt) {
      divMain.style.display = "none";
      let timer;
      clearTimeout(timer);
      timer = setTimeout(setMainHeight, 200);
    });
    function setMainHeight() {
      divMain.style.display = "block";
      divMain.style.height = window.innerHeight + "px";
    }
    setMainHeight();
    // Create navigation control
    const myNav = new UI.AppNavigation();
    divMain.appendChild(myNav.element);
    myNav.element.style.width = "100%";
    myNav.element.style.height = "100%";
    (async function () {
      const responseGameInfo = await fetchRequestGET(urlEndpointGameInfo.href);
      const objGameInfo = await responseGameInfo.json();
      createMenu(objGameInfo.title);
    })();
    function createMenu(title) {
      const divStart = myNav.addLayout({
        title: title,
        shortTitle: title,
      });
      const menu = new UI.MenuTiles();
      divStart.appendChild(menu.element);
      menu.element.style.width = "100%";
      menu.element.style.height = "100%";
      menu.addTiles([
        {
          text: "Maps",
          handler: function () {
            drawMaps();
          },
        },
        {
          text: "Units",
          handler: function () {
            drawUnits();
          },
        },
        {
          text: "Options",
          handler: function () {
            drawOptions();
          },
        }
      ]);
    }
    function drawMaps() {
      
    }
    function drawUnits() {
      
    }
    let currentOptions;
    function drawOptions() {
      const divOptions = myNav.addLayout({
        title: "Player Options",
        shortTitle: "Player Options",
      });
      async function getOption(optionId) {
        const urlEndpointGetOption = new URL("./option/" + optionId, urlBase.href);
        const responseGetOption = await fetchRequestGET(urlEndpointGetOption);
        return await responseGetOption.json();
      }
      let playerOptions;
      let divPlayerOptions = document.createElement("div");
      divOptions.appendChild(divPlayerOptions);
      divPlayerOptions.style = "display:block;position:absolute;left:0%;top:0%;width:100%;height:70%;";
      const btnSubmit = document.createElement("button");
      divOptions.appendChild(btnSubmit);
      btnSubmit.style = "display:block;position:absolute;left:0%;top:80%;width:50%;height:20%;";
      btnSubmit.append("Submit");
      if (token === "") {
        btnSubmit.disabled = true;
      }
      btnSubmit.addEventListener("click", function (evt) {
        let objAction = newGameOptions.createAction();
        const jsonAction = JSON.stringify(objAction);
        const blobAction = new Blob( [ jsonAction ], { type: "application/json" });
        const urlEndpointAction = new URL("./game/" + gameId + "/action/", urlBase.href);
        (async function () {
          try {
            const response = await fetchRequestPOST(urlEndpointAction.href, blobAction);
            if (response.status !== 200) {
              throw "Failed to create new game";
            }
            alert("New Game Created!");
          } catch (e) {
            console.error(e);
          }
        })();
      });
      const btnRefresh = document.createElement("button");
      divOptions.appendChild(btnRefresh);
      btnRefresh.style = "display:block;position:absolute;left:50%;top:80%;width:50%;height:20%;";
      btnRefresh.append("Refresh");
      if (token === "") {
        btnRefresh.disabled = true;
      }
      btnRefresh.addEventListener("click", refreshOptions);
      refreshOptions();
      function refreshOptions() {
        const urlEndpointPlayerOptions = new URL("./game/" + gameId + "/options/", urlBase.href);
        (async function () {
          try {
            const response = await fetchRequestGET(urlEndpointPlayerOptions.href);
            if (response.status !== 200) {
              throw "Failed to obtain options.";
            }
            let optionId = await response.text();
            if (optionId.length >= 2 && optionId.startsWith("\"") && optionId.endsWith("\"")) {
              optionId = optionId.slice(1, -1);
              console.log("Please remove the quotes from the response body.");
            }
            currentOptions = await getOption(optionId);
            playerOptions = new UI.Options(getOption, currentOptions);
            divPlayerOptions.replaceWith(playerOptions.element);
            divPlayerOptions.style = "display:block;position:absolute;left:0%;top:0%;width:100%;height:70%;";
            alert("Options Refreshed!");
          } catch (e) {
            console.error(e);
          }
        })();
      }
    }
  } catch (e) {
    console.error(e);
  }
}
