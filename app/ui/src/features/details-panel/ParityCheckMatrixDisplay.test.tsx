import { ChakraProvider } from "@chakra-ui/react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ParityCheckMatrixDisplay } from "./ParityCheckMatrixDisplay";

const mockSetError = jest.fn();

jest.mock("@/stores/canvasStateStore.ts", () => ({
  useCanvasStore: (selector: (state: unknown) => unknown) =>
    selector({ setError: mockSetError, droppedLegos: [] })
}));

jest.mock("@/stores/panelConfigStore.ts", () => ({
  usePanelConfigStore: (selector: (state: unknown) => unknown) => selector({})
}));

const writeText = jest.fn();

const bitflipMatrix = [
  [0, 0, 0, 1, 1, 0],
  [0, 0, 0, 0, 1, 1],
  [1, 1, 1, 0, 0, 0]
];

function copyAsPauliStrings(matrix: number[][], selectedRows: number[] = []) {
  render(
    <ChakraProvider>
      <ParityCheckMatrixDisplay matrix={matrix} selectedRows={selectedRows} />
    </ChakraProvider>
  );
  fireEvent.keyDown(screen.getByRole("button", { name: "Matrix actions" }), {
    key: "ArrowDown"
  });
  fireEvent.click(
    screen.getByRole("menuitem", { name: "Copy as Pauli strings" })
  );
}

describe("Copy PCM as Pauli strings", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    writeText.mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText }
    });
    global.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  });

  it("copies all generators in matrix order with one Pauli string per line", () => {
    copyAsPauliStrings(bitflipMatrix, [1]);
    expect(writeText).toHaveBeenCalledWith("ZZI\nIZZ\nXXX");
  });

  it("copies mixed Pauli operators, including Y and identity", () => {
    copyAsPauliStrings([[0, 1, 1, 0, 0, 0, 1, 1]]);
    expect(writeText).toHaveBeenCalledWith("IXYZ");
  });

  it("reports a rejected clipboard write", async () => {
    writeText.mockRejectedValueOnce(new Error("Permission denied"));
    copyAsPauliStrings(bitflipMatrix);
    await waitFor(() =>
      expect(mockSetError).toHaveBeenCalledWith(
        "Failed to copy to clipboard: Error: Permission denied"
      )
    );
  });
});
