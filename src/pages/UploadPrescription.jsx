
import React, { useState } from "react";
import {
  UploadCloud,
  ShieldCheck,
  Bot,
  Store,
  FileText,
  ScanText,
  X,
  AlertCircle,
  CheckCircle,
  LoaderCircle,
  Search,
} from "lucide-react";

export default function UploadPrescription() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [medicines, setMedicines] = useState([]);
  const [scanned, setScanned] = useState(false);

  const handleFileUpload = (e) => {
    const selectedFile = e.target.files?.[0];
    e.target.value = "";

    if (!selectedFile) return;

    setError("");
    setMedicines([]);
    setScanned(false);

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "application/pdf",
    ];

    if (!allowedTypes.includes(selectedFile.type)) {
      setError("Please upload a JPG, PNG, or PDF file.");
      return;
    }

    if (selectedFile.size > 3 * 1024 * 1024) {
  setError("File size must not exceed 3 MB.");
  return;
}

    setFile(selectedFile);

    setPreview(
      selectedFile.type.startsWith("image/")
        ? URL.createObjectURL(selectedFile)
        : ""
    );
  };

  const removeFile = () => {
    if (preview) URL.revokeObjectURL(preview);

    setFile(null);
    setPreview("");
    setMedicines([]);
    setScanned(false);
    setError("");
  };


const handleScan = async () => {
  if (!file) {
    setError("Please upload a prescription first.");
    return;
  }

  setLoading(true);
  setError("");
  setMedicines([]);
  setScanned(false);

  try {
    // Convert uploaded file into Base64
    const image = await new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(
        new Error("Could not read the prescription file.")
      );

      reader.readAsDataURL(file);
    });

    // Send JSON to the existing Vercel API
    const response = await fetch("/api/prescription", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        image,
        mimeType: file.type,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error || "Prescription scanning failed."
      );
    }

    if (!Array.isArray(data.medicines)) {
      throw new Error("Invalid scanner response.");
    }

    // Display extracted medicines in existing UI
    setMedicines(
      data.medicines.map((medicine, index) => ({
        id: index + 1,
        name: medicine.name || "",
        strength: medicine.strength || "",
        dosage: medicine.dosage || "",
        frequency: medicine.frequency || "",
        duration: medicine.duration || "",
        confidence: medicine.confidence ?? null,
        verified: false,
      }))
    );

    setScanned(true);

  } catch (err) {
    setError(
      err.message ||
      "Unable to scan prescription. Please try again."
    );
  } finally {
    setLoading(false);
  }
};


  const updateMedicine = (id, field, value) => {
    setMedicines((current) =>
      current.map((medicine) =>
        medicine.id === id
          ? { ...medicine, [field]: value, verified: false }
          : medicine
      )
    );
  };

  const verifyMedicine = (id) => {
    setMedicines((current) =>
      current.map((medicine) =>
        medicine.id === id
          ? { ...medicine, verified: true }
          : medicine
      )
    );
  };

  const findMedicines = () => {
    const verified = medicines.filter(
      (medicine) =>
        medicine.verified && medicine.name.trim()
    );

    if (verified.length === 0) {
      setError(
        "Please review and verify at least one medicine first."
      );
      return;
    }

    // Connect this action to NearMyMed's medicine search
    // and pharmacy availability flow.
    const query = verified
      .map((medicine) => medicine.name.trim())
      .join(", ");

    window.location.href =
      "/find-medicines?q=" + encodeURIComponent(query);
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-10">
      <div className="mb-8">
        <div className="inline-flex items-center gap-2 rounded-full
          bg-emerald-50 text-emerald-700 px-4 py-2 text-sm mb-4">
          <ShieldCheck size={16} />
          Prescription assistance
        </div>

        <h1 className="text-4xl font-bold text-slate-900">
          Upload Doctor's Prescription
        </h1>

        <p className="text-slate-500 mt-3 text-lg">
          Upload your prescription to extract medicine details
          and find matching medicines nearby.
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border
          border-slate-200 rounded-3xl p-6 sm:p-8">

          <div className="border-2 border-dashed
            border-slate-300 rounded-2xl p-8 sm:p-12
            flex flex-col items-center text-center">

            <div className="w-20 h-20 rounded-full bg-emerald-50
              flex items-center justify-center mb-5">
              <UploadCloud size={40} className="text-emerald-600" />
            </div>

            <h2 className="text-2xl font-semibold">
              Upload Prescription
            </h2>

            <p className="text-slate-500 mt-2">
              JPG, PNG and PDF files supported
            </p>

            <label className="mt-6 cursor-pointer
              bg-emerald-600 hover:bg-emerald-700 text-white
              px-6 py-3 rounded-xl font-medium transition">
              Choose File
              <input
                type="file"
                className="hidden"
                accept=".jpg,.jpeg,.png,.pdf"
                onChange={handleFileUpload}
                disabled={loading}
              />
            </label>

            <p className="text-sm text-slate-400 mt-4">
              Maximum file size: 3 MB
            </p>
          </div>

          {file && (
            <div className="mt-6 border border-emerald-100
              bg-emerald-50 rounded-2xl p-4">

              <div className="flex items-center gap-3">
                {preview ? (
                  <img
                    src={preview}
                    alt="Prescription preview"
                    className="w-20 h-20 object-cover rounded-lg"
                  />
                ) : (
                  <FileText
                    size={36}
                    className="text-emerald-700"
                  />
                )}

                <div className="flex-1 min-w-0">
                  <p className="font-medium text-emerald-800
                    break-all">
                    {file.name}
                  </p>
                  <p className="text-sm text-slate-500">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>

                <button
                  type="button"
                  onClick={removeFile}
                  disabled={loading}
                  aria-label="Remove prescription"
                  className="p-2 rounded-lg hover:bg-emerald-100"
                >
                  <X size={20} />
                </button>
              </div>

              <button
                type="button"
                onClick={handleScan}
                disabled={loading}
                className="mt-5 w-full flex justify-center
                  items-center gap-2 rounded-xl bg-emerald-600
                  hover:bg-emerald-700 disabled:opacity-60
                  text-white px-5 py-3 font-semibold"
              >
                {loading ? (
                  <>
                    <LoaderCircle size={20} className="animate-spin" />
                    Reading prescription...
                  </>
                ) : (
                  <>
                    <ScanText size={20} />
                    Scan Prescription
                  </>
                )}
              </button>
            </div>
          )}

          {error && (
            <div role="alert" className="mt-5 flex gap-2
              items-start rounded-xl bg-red-50 border
              border-red-100 p-4 text-red-700">
              <AlertCircle size={20} className="shrink-0 mt-0.5" />
              <p className="text-sm">{error}</p>
            </div>
          )}

          {scanned && (
            <div className="mt-6 space-y-4">
              <div className="flex items-center gap-2 text-emerald-700">
                <CheckCircle size={22} />
                <h2 className="text-xl font-bold">
                  Extracted Medicine Details
                </h2>
              </div>

              <p className="text-sm text-slate-500">
                Review every field against the original prescription.
                Extraction alone does not confirm a medicine or dosage.
              </p>

              {medicines.length === 0 && (
                <p className="rounded-xl bg-amber-50 p-4 text-amber-800">
                  No medicines were extracted. Try a clearer image
                  or ask a pharmacist to review the prescription.
                </p>
              )}

              {medicines.map((medicine) => (
                <div key={medicine.id} className="border
                  border-slate-200 rounded-2xl p-4 space-y-3">

                  <label className="block text-sm font-medium">
                    Medicine name
                    <input
                      value={medicine.name}
                      onChange={(e) => updateMedicine(
                        medicine.id, "name", e.target.value
                      )}
                      className="mt-1 w-full border rounded-lg
                        p-3 outline-emerald-600"
                      placeholder="Unclear? Check with a pharmacist"
                    />
                  </label>

                  <div className="grid sm:grid-cols-2 gap-3">
                    {[
                      ["strength", "Strength"],
                      ["dosage", "Dosage"],
                      ["frequency", "Frequency"],
                      ["duration", "Duration"],
                    ].map(([field, label]) => (
                      <label key={field}
                        className="text-sm font-medium">
                        {label}
                        <input
                          value={medicine[field]}
                          onChange={(e) => updateMedicine(
                            medicine.id, field, e.target.value
                          )}
                          className="mt-1 w-full border rounded-lg
                            p-3 outline-emerald-600"
                          placeholder="Not identified"
                        />
                      </label>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => verifyMedicine(medicine.id)}
                    className={
                      "rounded-lg px-4 py-2 text-sm font-medium " +
                      (medicine.verified
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-100 text-slate-700")
                    }
                  >
                    {medicine.verified
                      ? "Details reviewed"
                      : "I have checked these details"}
                  </button>

                  {medicine.confidence !== null && (
                    <p className="text-xs text-slate-500">
                      Scanner confidence: {medicine.confidence}%
                      {" — verify against the original prescription."}
                    </p>
                  )}
                </div>
              ))}

              {medicines.length > 0 && (
                <button
                  type="button"
                  onClick={findMedicines}
                  className="w-full flex justify-center items-center
                    gap-2 bg-emerald-600 hover:bg-emerald-700
                    text-white rounded-xl p-4 font-semibold"
                >
                  <Search size={20} />
                  Find Verified Medicines
                </button>
              )}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200
          rounded-3xl p-6">
          <h3 className="text-xl font-semibold mb-6">
            Why Upload?
          </h3>

          <div className="space-y-6">
            <div className="flex gap-3">
              <Store size={20}
                className="text-emerald-600 mt-1 shrink-0" />
              <div>
                <p className="font-medium">Check Availability</p>
                <p className="text-sm text-slate-500">
                  Search for matching medicines at nearby pharmacies.
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <ShieldCheck size={20}
                className="text-emerald-600 mt-1 shrink-0" />
              <div>
                <p className="font-medium">Privacy Matters</p>
                <p className="text-sm text-slate-500">
                  Prescription processing should use secure
                  transmission and restricted access.
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <Bot size={20}
                className="text-emerald-600 mt-1 shrink-0" />
              <div>
                <p className="font-medium">AI Assistance</p>
                <p className="text-sm text-slate-500">
                  Extract medicine details for review before searching.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 bg-white border border-slate-200
        rounded-3xl p-6">
        <h3 className="font-semibold mb-4">Supported Formats</h3>
        <div className="flex flex-wrap gap-3">
          {["JPG", "PNG", "PDF", "Maximum 3 MB"].map((item) => (
            <span key={item} className="px-4 py-2 bg-slate-100
              rounded-full text-sm">
              {item}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
