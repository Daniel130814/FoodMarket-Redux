// Perfiles de chef en Redux (GET /chef-profiles, público): la presentación de cada chef.
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL;

export const fetchChefProfiles = createAsyncThunk(
  "chefProfiles/fetchChefProfiles",
  async () => {
    const { data: cuerpo } = await axios.get(`${API_URL}/chef-profiles`);
    return cuerpo.data ?? []; // la lista vacía llega como null
  },
);

const chefProfilesSlice = createSlice({
  name: "chefProfiles",
  initialState: { chefProfiles: [], loading: false, error: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchChefProfiles.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchChefProfiles.fulfilled, (state, action) => {
        state.loading = false;
        state.chefProfiles = action.payload;
      })
      .addCase(fetchChefProfiles.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      });
  },
});

export default chefProfilesSlice.reducer;
