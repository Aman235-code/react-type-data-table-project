import { useEffect, useState, useRef } from "react";
import { PrimeReactProvider } from "primereact/api";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { ChevronDown } from "lucide-react";
import { OverlayPanel } from "primereact/overlaypanel";
import "primereact/resources/themes/lara-light-cyan/theme.css";


interface Artwork {
  id: number;
  title: string;
  place_of_origin: string;
  artist_display: string;
  inscriptions: string;
  date_start: number;
  date_end: number;
}

interface ApiResponse {
  pagination: {
    total: number;
    limit: number;
    total_pages: number;
    current_page: number;
  };
  data: Artwork[];
}

function App() {
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsToSelect, setRowsToSelect] = useState("");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const op = useRef<OverlayPanel>(null);

  const fetchArtworks = async (page: number) => {
    try {
      setLoading(true);
      const response = await fetch(
        `https://api.artic.edu/api/v1/artworks?page=${page}`
      );
      const json: ApiResponse = await response.json();
      setArtworks(
        json.data.map((item, index) => ({
          ...item,
          id: item.id || index + (page - 1) * 12,
        }))
      );
      setTotalRecords(json.pagination.total);
      setLoading(false);
    } catch (error) {
      console.error("Error fetching artworks:", error);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchArtworks(currentPage);
  }, [currentPage]);

  const onPageChange = (e: { first: number; rows: number }) => {
    const newPage = Math.floor(e.first / e.rows) + 1;
    setCurrentPage(newPage);
  };

  const titleHeader = (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "6px",
        cursor: "pointer",
      }}
      onClick={(e) => op.current?.toggle(e)}
    >
      <ChevronDown size={16} />
      <span>Title</span>
      <OverlayPanel ref={op} dismissable={false}>
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "0.5rem",
            padding: "1rem",
            width: "220px",
            backgroundColor: "#f3f4f6",
            borderRadius: "6px",
            boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
          }}
        >
          <input
            type="number"
            placeholder="Select Rows..."
            value={rowsToSelect}
            onChange={(e) => setRowsToSelect(e.target.value)}
            style={{
              padding: "0.5rem",
              borderRadius: "4px",
              border: "1px solid #ccc",
              width: "100%",
            }}
          />
          <button
            type="button"
            disabled={submitting}
            style={{
              padding: "0.5rem 1rem",
              borderRadius: "4px",
              border: "none",
              backgroundColor: submitting ? "#94a3b8" : "#0ea5e9",
              color: "#fff",
              cursor: submitting ? "not-allowed" : "pointer",
              width: "100%",
              fontWeight: "bold",
            }}
            onClick={async () => {
              const count = Number(rowsToSelect);
              if (isNaN(count) || count <= 0) return;

              setSubmitting(true);

              const rowsPerPage = 12;
              const totalPages = Math.ceil(count / rowsPerPage);
              const allSelectedIds: number[] = [];

              for (let page = 1; page <= totalPages; page++) {
                const response = await fetch(
                  `https://api.artic.edu/api/v1/artworks?page=${page}`
                );
                const json: ApiResponse = await response.json();

                const pageData = json.data.map((item, idx) => ({
                  ...item,
                  id: item.id || idx + (page - 1) * rowsPerPage,
                }));

                const remaining = count - allSelectedIds.length;
                const take = pageData.slice(0, remaining).map((r) => r.id);
                allSelectedIds.push(...take);
              }

              setSelectedIds((prev) =>
                Array.from(new Set([...prev, ...allSelectedIds]))
              );

              // Small delay to ensure DataTable updates
              setTimeout(() => {
                setSubmitting(false);
                op.current?.hide();
              }, 500);
            }}
          >
            {submitting ? "Selecting..." : "Submit"}
          </button>
        </div>
      </OverlayPanel>
    </div>
  );

  return (
    <PrimeReactProvider>
      <div
        className="p-4"
        style={{
          maxWidth: "95%",
          margin: "0 auto",
          fontFamily: "Arial, sans-serif",
        }}
      >
        <h1
          style={{
            marginBottom: "2rem",
            textAlign: "center",
            color: "#0ea5e9",
            fontSize: "2rem",
          }}
        >
          Art Institute of Chicago - Artworks
        </h1>

        <div
          style={{
            backgroundColor: "#ffffff",
            padding: "1rem",
            borderRadius: "8px",
            boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
          }}
        >
          <DataTable
            value={artworks}
            dataKey="id"
            selection={artworks.filter((a) => selectedIds.includes(a.id))}
            selectionMode="checkbox"
            onSelectionChange={(e) => {
              const selectedThisPage = e.value.map((row: Artwork) => row.id);
              const otherIds = selectedIds.filter(
                (id) => !artworks.some((a) => a.id === id)
              );
              setSelectedIds([...otherIds, ...selectedThisPage]);
            }}
            lazy
            paginator
            first={(currentPage - 1) * 12}
            rows={12}
            totalRecords={totalRecords}
            loading={loading}
            onPage={onPageChange}
            tableStyle={{ minWidth: "70rem" }}
            stripedRows
          >
            <Column selectionMode="multiple" headerStyle={{ width: "3rem" }}></Column>
            <Column field="title" header={titleHeader}></Column>
            <Column field="place_of_origin" header="Place of Origin"></Column>
            <Column field="artist_display" header="Artist Display"></Column>
            <Column field="inscriptions" header="Inscriptions"></Column>
            <Column field="date_start" header="Start Date"></Column>
            <Column field="date_end" header="End Date"></Column>
          </DataTable>
        </div>
      </div>
    </PrimeReactProvider>
  );
}

export default App;
