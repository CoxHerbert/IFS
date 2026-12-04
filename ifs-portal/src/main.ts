import { createApp } from "vue";
import {
  Alert,
  Button,
  Card,
  Collapse,
  ConfigProvider,
  DatePicker,
  Descriptions,
  Divider,
  Empty,
  Form,
  Input,
  Menu,
  Table,
  Pagination,
  Modal,
  Radio,
  Result,
  Segmented,
  Select,
  Space,
  Spin,
  Tag,
} from "ant-design-vue";
import "ant-design-vue/dist/reset.css";
import App from "@/App.vue";
import router from "@/router/index";
import { createPinia } from "pinia";
import "./style.css";
const app = createApp(App).use(createPinia()).use(router);
for (const component of [
  Alert,
  Button,
  Card,
  Collapse,
  ConfigProvider,
  DatePicker,
  Descriptions,
  Divider,
  Empty,
  Form,
  Input,
  Menu,
  Table,
  Pagination,
  Modal,
  Radio,
  Result,
  Segmented,
  Select,
  Space,
  Spin,
  Tag,
])
  app.use(component);
app.mount("#app");

