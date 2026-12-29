// runs a few Brainfuck2 programs in its picture.
// this isn't the real interpreter, it just shows what the real one prints

// each program is a list of [command, what it prints]
const PROGRAMS = [
    // hello world
    [
        ["!01001000;", "H"], ["!01100101;", "e"], ["!01101100;", "l"], ["!01101100;", "l"], ["!01101111;", "o"],
        ["!-;", " "],
        ["!01110111;", "w"], ["!01101111;", "o"], ["!01110010;", "r"], ["!01101100;", "l"], ["!01100100;", "d"],
        ["!00100001;", "!"],
    ],
    // addition
    [["+10%5;", "15"]],
    // subtraction
    [["-10%8;", "2"]],
    // numbers in binary
    [["\"100;", "1100100"]],
];

const COMMAND_TIME = 500; // the real one also takes half a second for every command
const PAUSE = 2200;       // how long the result stays before the next program

const brainfuck = document.getElementById("brainfuck");
let brainfuckVisible = false;

whenVisible(brainfuck, (visible) => brainfuckVisible = visible);

function wait(time) {
    return new Promise((resolve) => setTimeout(resolve, time));
}

// put a program on the screen, and return the parts that change
function showProgram(program) {
    const code = document.createElement("div");
    code.className = program.length > 4 ? "program long" : "program";

    const commands = program.map(([command]) => {
        const element = document.createElement("span");
        element.textContent = command;
        code.append(element);
        return element;
    });

    const output = document.createElement("div");
    output.textContent = "> ";

    brainfuck.replaceChildren(code, output);
    return { commands, output };
}

async function runProgram(program) {
    const { commands, output } = showProgram(program);

    for(let i = 0; i < program.length; i++) {
        await wait(COMMAND_TIME);
        commands[i].classList.add("done");
        output.textContent += program[i][1];
    }
}

async function runForever() {
    showProgram(PROGRAMS[0]); // so that it isn't empty before it starts

    for(let i = 0; true; i = (i + 1) % PROGRAMS.length) {
        // don't run while nobody is looking
        while(!brainfuckVisible) {
            await wait(300);
        }

        await runProgram(PROGRAMS[i]);
        await wait(PAUSE);
    }
}

// without animations, just show hello world with its result
if(lessMotion) {
    const { commands, output } = showProgram(PROGRAMS[0]);
    commands.forEach((command) => command.classList.add("done"));
    output.textContent += PROGRAMS[0].map((command) => command[1]).join("");
}
else {
    runForever();
}
